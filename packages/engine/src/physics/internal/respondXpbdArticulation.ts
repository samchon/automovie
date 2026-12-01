import type {
  IAutoMovieEntry,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalJointChart } from "../AutoMovieEnginePhysicalJointChart";
import { AutoMovieEnginePhysicalRotationVector } from "../AutoMovieEnginePhysicalRotationVector";
import { AutoMovieEngineXpbdArticulation } from "../AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdJoint } from "../AutoMovieEngineXpbdJoint";
import { AutoMovieEngineXpbdMath } from "../AutoMovieEngineXpbdMath";
import { reachesXpbdJointBound } from "./reachesXpbdJointBound";
import { readXpbdJointCoordinate } from "./readXpbdJointCoordinate";
import { readXpbdJointDirections } from "./readXpbdJointDirections";
import { readXpbdJointRelation } from "./readXpbdJointRelation";
import { solveXpbdArticulation } from "./solveXpbdArticulation";
import { solveXpbdArticulationResponse } from "./solveXpbdArticulationResponse";
import type { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";

/*
 * The articulated response of the trees a pass's contacts touch to positional
 * impulses (Kokkevis 2004, "Practical physics for articulated characters", Game
 * Developers Conference; Featherstone 2008, section 7.5): a contact's
 * correction on a jointed body moves its whole tree along the joints' free
 * axes, as the joints' impulses carry it, instead of moving the one body off
 * its joints. Each touched tree is built and factored once per position pass at
 * `h = 0` (an instant's impulse: no motor damps it). A correction that would
 * carry a free axis's coordinate onto or past one of its bounds
 * (`reachesXpbdJointBound`) holds that axis as prescribed motion
 * (`IAxis.locked`, Featherstone 2008, section 7.3) and its tree is factored
 * again before the correction is solved again
 * (`IAutoMovieXpbdPointResponse.limit`), so a contact never carries a joint
 * past its limit; an axis once held stays held for the pass. The move is taken
 * in joint space: the root by its change and every other body placed from its
 * parent by the joint transform at the moved coordinates (`place`).
 * Parameter joints: The world's joints, in creation order.
 * Parameter contacts: The pass's contacts; only the trees they touch are prepared.
 * Returns: The responder for one position pass.
 */
export function respondXpbdArticulation(
  joints: readonly AutoMovieEngineXpbdJoint[],
  contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
): AutoMovieEngineXpbdWorld.IArticulationResponder {
  const kept: AutoMovieEngineXpbdArticulation.IForest =
    solveXpbdArticulation.forest(joints);

  // Each tree a contact touches, prepared once for the pass by its root, and
  // each of its bodies' root.
  const prepared: IAutoMovieEntry<
    AutoMovieEngineXpbdArticulation.INode,
    IPrepared | null
  >[] = [];
  const owners: IAutoMovieEntry<
    AutoMovieEngineXpbdBody,
    AutoMovieEngineXpbdArticulation.INode
  >[] = [];
  for (const contact of contacts)
    for (const body of [contact.a.body, contact.b.body]) {
      const node: AutoMovieEngineXpbdArticulation.INode | undefined =
        kept.nodes.find((entry) => entry.key === body)?.value;
      if (node === undefined || !body.dynamic) continue;
      const top: AutoMovieEngineXpbdArticulation.INode =
        AutoMovieEngineXpbdArticulation.root(node);
      if (prepared.some((entry) => entry.key === top)) continue;
      const tree: IPrepared | null = prepare(top);
      prepared.push({ key: top, value: tree });
      if (tree !== null)
        for (const state of tree.tree.states)
          owners.push({ key: state.body, value: top });
    }
  return {
    has: (body: AutoMovieEngineXpbdBody): boolean => {
      const top: AutoMovieEngineXpbdArticulation.INode | undefined =
        owners.find((entry) => entry.key === body)?.value;
      return (
        body.dynamic &&
        top !== undefined &&
        prepared.find((entry) => entry.key === top)!.value !== null
      );
    },
    respond: (
      impulses: readonly AutoMovieEngineXpbdWorld.IPointImpulse[],
    ): AutoMovieEngineXpbdWorld.IPointResponse | null =>
      respond(prepared, owners, impulses),
  };
}

/*
 * A tree built and factored for one position pass.
 */
interface IPrepared {
  /*
   * The tree.
   */
  tree: AutoMovieEngineXpbdArticulation.ITree;

  /*
   * Its edges' joints, in the tree's edge order.
   */
  joints: AutoMovieEngineXpbdJoint[];

  /*
   * Its factor at `h = 0`, with the axes held so far.
   */
  factored: AutoMovieEngineXpbdArticulation.IFactor;

  /*
   * Each edge's free coordinates as the pass has moved them
   * (`readXpbdJointCoordinate`); none for an axis with no coordinate of its
   * own.
   */
  coordinates: (number | null)[][];
}

/*
 * A response's velocity changes and joint rates, per unit multiplier.
 */
interface IMove {
  /*
   * Each state's spatial velocity change.
   */
  change: number[][];

  /*
   * Each edge's free-axis rate changes.
   */
  rates: number[][];
}

/*
 * A joint's relation before a move: its relative rotation and anchor gap.
 */
interface IRelation {
  /*
   * The child's anchor frame relative to the parent's, normalised.
   */
  relative: IAutoMovieQuaternion;

  /*
   * The child's anchor less the parent's, world, metres.
   */
  gap: IAutoMovieVector3;
}

/*
 * Build and factor one tree for a position pass; none when singular.
 */
function prepare(top: AutoMovieEngineXpbdArticulation.INode): IPrepared | null {
  const joints: AutoMovieEngineXpbdJoint[] = [];
  const tree: AutoMovieEngineXpbdArticulation.ITree = solveXpbdArticulation.build(
    top,
    joints,
  );
  const factored: AutoMovieEngineXpbdArticulation.IFactor | null =
    solveXpbdArticulationResponse.factor(tree, 0);
  if (factored === null) return null;
  return {
    tree,
    joints,

    factored,
    coordinates: joints.map(
      (joint: AutoMovieEngineXpbdJoint): (number | null)[] => {
        const relative: IAutoMovieQuaternion = readXpbdJointRelation(joint);
        return joint.joint.axes.map(
          (declared: IAutoMoviePhysicalJointAxis): number | null =>
            readXpbdJointCoordinate(joint.joint, relative, declared),
        );
      },
    ),
  };
}

/*
 * The response of the impulses' trees to the impulses acting together: one
 * propagation per impulse through its tree's factor, summed per tree, and the
 * row's generalised inverse mass read from the sum.
 */
function respond(
  prepared: IAutoMovieEntry<
    AutoMovieEngineXpbdArticulation.INode,
    IPrepared | null
  >[],
  owners: readonly IAutoMovieEntry<
    AutoMovieEngineXpbdBody,
    AutoMovieEngineXpbdArticulation.INode
  >[],
  impulses: readonly AutoMovieEngineXpbdWorld.IPointImpulse[],
): AutoMovieEngineXpbdWorld.IPointResponse | null {
  // Each impulse's tree; a body no prepared tree holds has none.
  const tops: AutoMovieEngineXpbdArticulation.INode[] = [];
  const ready: IPrepared[] = [];
  for (const impulse of impulses) {
    const top: AutoMovieEngineXpbdArticulation.INode | undefined = owners.find(
      (entry) => entry.key === impulse.body,
    )?.value;
    if (top === undefined) return null;
    const tree: IPrepared | null | undefined = prepared.find(
      (entry) => entry.key === top,
    )?.value;
    if (tree === undefined || tree === null) return null;
    tops.push(top);
    ready.push(tree);
  }
  const states: number[] = impulses.map(
    (impulse: AutoMovieEngineXpbdWorld.IPointImpulse, i: number): number =>
      ready[i]!.tree.states.findLastIndex(
        (state: AutoMovieEngineXpbdArticulation.IState): boolean =>
          state.body === impulse.body,
      ),
  );
  const moves: IAutoMovieEntry<
    AutoMovieEngineXpbdArticulation.INode,
    IMove
  >[] = [];
  impulses.forEach(
    (impulse: AutoMovieEngineXpbdWorld.IPointImpulse, i: number): void => {
      const response: AutoMovieEngineXpbdArticulation.IResponse =
        solveXpbdArticulationResponse.propagate(ready[i]!.tree, ready[i]!.factored, false, {
          state: states[i]!,
          impulse: AutoMovieEngineXpbdArticulation.spatialImpulse(
            AutoMovieEngineVector3.subtract(
              impulse.point,
              ready[i]!.tree.origin,
            ),
            impulse.direction,
          ),
        });
      const at: number = moves.findIndex((entry) => entry.key === tops[i]!);
      const sum: IMove | undefined = moves[at]?.value;
      moves.splice(at < 0 ? moves.length : at, 1, {
        key: tops[i]!,
        value:
          sum === undefined
            ? { change: response.change, rates: response.rates }
            : {
                change: add(sum.change, response.change),
                rates: add(sum.rates, response.rates),
              },
      });
    },
  );

  // The row's generalised inverse mass: each impulse's direction against the
  // displacement of its point under all of them.
  let weight: number = 0;
  impulses.forEach(
    (impulse: AutoMovieEngineXpbdWorld.IPointImpulse, i: number): void => {
      weight += AutoMovieEngineVector3.dot(
        impulse.direction,
        solveXpbdArticulationResponse.pointChange(
          moves.find((entry) => entry.key === tops[i]!)!.value.change[states[i]!]!,
          AutoMovieEngineVector3.subtract(impulse.point, ready[i]!.tree.origin),
        ),
      );
    },
  );
  return {
    weight,
    limit: (scale: number): boolean => limit(prepared, moves, scale),
    apply: (scale: number): void => {
      for (const { key: top, value: move } of moves)
        advance(
          prepared.find((entry) => entry.key === top)!.value!,
          move,
          scale,
        );
    },
  };
}

/*
 * Hold every free axis a move by a multiplier would carry onto or past one of
 * its bounds and factor its tree again; a tree that turns singular answers none
 * for the rest of the pass. True when any axis was newly held.
 */
function limit(
  prepared: IAutoMovieEntry<
    AutoMovieEngineXpbdArticulation.INode,
    IPrepared | null
  >[],
  moves: readonly IAutoMovieEntry<
    AutoMovieEngineXpbdArticulation.INode,
    IMove
  >[],
  scale: number,
): boolean {
  let held: boolean = false;
  for (const { key: top, value: move } of moves) {
    const at: number = prepared.findIndex((entry) => entry.key === top);
    const tree: IPrepared = prepared[at]!.value!;
    let newly: boolean = false;
    tree.tree.edges.forEach(
      (edge: AutoMovieEngineXpbdArticulation.IEdge, e: number): void =>
        edge.axes.forEach(
          (axis: AutoMovieEngineXpbdArticulation.IAxis, k: number): void => {
            const q: number | null = tree.coordinates[e]![k]!;
            if (
              axis.locked !== true &&
              q !== null &&
              reachesXpbdJointBound(
                tree.joints[e]!.joint.axes[k]!,
                q + move.rates[e]![k]! * scale,
              )
            ) {
              axis.locked = true;
              newly = true;
            }
          },
        ),
    );
    if (!newly) continue;
    const factored: AutoMovieEngineXpbdArticulation.IFactor | null =
      solveXpbdArticulationResponse.factor(tree.tree, 0);
    if (factored === null) prepared[at] = { key: top, value: null };
    else tree.factored = factored;
    held = true;
  }
  return held;
}

/*
 * Take one tree's move by a multiplier in joint space: the root by its own
 * change, every other body placed by its joint's model at its new position
 * variables, parents first (Featherstone 2008, chapter 4: a body's pose is its
 * parent's composed with the joint transform `X_J(q)`), and each free
 * coordinate advanced by its rate.
 */
function advance(tree: IPrepared, move: IMove, scale: number): void {
  // The joints' present relations, read before any body moves.
  const before: IRelation[] = tree.joints.map(relate);
  const c: number[] = move.change[0]!;
  const top: AutoMovieEngineXpbdBody = tree.tree.states[0]!.body;
  AutoMovieEngineXpbdMath.displace(
    top,
    AutoMovieEngineVector3.scale(
      solveXpbdArticulationResponse.pointChange(
        c,
        AutoMovieEngineVector3.subtract(top.center, tree.tree.origin),
      ),
      scale,
    ),
    { x: c[0]! * scale, y: c[1]! * scale, z: c[2]! * scale },
  );
  tree.joints.forEach((joint: AutoMovieEngineXpbdJoint, e: number): void =>
    place(
      joint,
      before[e]!,
      move.rates[e]!.map((rate: number): number => rate * scale),
    ),
  );

  // Each free coordinate moves by its rate per unit multiplier.
  tree.coordinates.forEach((row: (number | null)[], e: number): void =>
    row.forEach((q: number | null, k: number): void => {
      if (q !== null) row[k] = q + move.rates[e]![k]! * scale;
    }),
  );
}

/*
 * A joint's relation at the present poses.
 */
function relate(joint: AutoMovieEngineXpbdJoint): IRelation {
  return {
    relative: readXpbdJointRelation(joint),
    gap: AutoMovieEngineVector3.subtract(
      anchor(joint.child, joint.childFrame().position),
      anchor(joint.parent, joint.parentFrame().position),
    ),
  };
}

/*
 * A body's world point of a frame position given in its body frame.
 */
function anchor(
  body: AutoMovieEngineXpbdBody,
  position: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    body.center,
    AutoMovieEngineQuaternion.rotateVector(
      body.orientation,
      AutoMovieEngineVector3.subtract(position, body.centerOfMass),
    ),
  );
}

/*
 * Place a joint's child from its parent's present pose by the joint's model at
 * its new position variables (Featherstone 2008, chapter 4, the joint transform
 * `X_J(q)`): a chart's free angles moved by their changes and the rest of the
 * relative rotation kept, `compose(q + dq) compose(q)^-1 r`, or, for a joint
 * without a chart, the relative rotation turned by the changes about its
 * frame's axes; the anchor gap is kept as it was.
 */
function place(
  joint: AutoMovieEngineXpbdJoint,
  before: IRelation,
  changes: readonly number[],
): void {
  const child: AutoMovieEngineXpbdBody = joint.child;
  if (!child.dynamic) return;
  const order: readonly IAutoMoviePhysicalJointAxis["axis"][] | undefined =
    joint.joint.order;
  let relative: IAutoMovieQuaternion;
  if (order !== undefined) {
    const angles: number[] = AutoMovieEnginePhysicalJointChart.nearest(
      joint.joint,
      before.relative,
    );
    const moved: number[] = [...angles];
    joint.joint.axes.forEach(
      (declared: IAutoMoviePhysicalJointAxis, k: number): void => {
        moved[order.indexOf(declared.axis)]! += changes[k]!;
      },
    );
    relative = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEnginePhysicalJointChart.compose(order, moved),
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEnginePhysicalJointChart.compose(order, angles),
        ),
      ),
      before.relative,
    );
  } else {
    const directions: IAutoMovieVector3[] = readXpbdJointDirections(
      joint.joint,
      before.relative,
    );
    let turn: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    changes.forEach((change: number, k: number): void => {
      turn = AutoMovieEngineVector3.addScaled(turn, directions[k]!, change);
    });
    relative = AutoMovieEngineQuaternion.multiply(
      AutoMovieEnginePhysicalRotationVector.exp(turn),
      before.relative,
    );
  }

  // The child's pose from its parent's through the joint's two frames.
  const pf: IAutoMovieRigidTransform = joint.parentFrame();
  const cf: IAutoMovieRigidTransform = joint.childFrame();
  child.orientation = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          joint.parent.orientation,
          pf.rotation,
        ),
        relative,
      ),
      AutoMovieEngineQuaternion.inverse(cf.rotation),
    ),
  );
  child.center = AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.add(anchor(joint.parent, pf.position), before.gap),
    AutoMovieEngineQuaternion.rotateVector(
      child.orientation,
      AutoMovieEngineVector3.subtract(cf.position, child.centerOfMass),
    ),
  );
}

/*
 * Two equal-shaped arrays of rows added entry by entry.
 */
function add(left: number[][], right: number[][]): number[][] {
  return left.map((row: number[], i: number): number[] =>
    row.map((value: number, j: number): number => value + right[i]![j]!),
  );
}
