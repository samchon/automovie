import type {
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
 * Returns: The responder for one position pass over its contacts; only the
 * trees they touch are prepared.
 */
export function prepareRespondXpbdArticulation(
  joints: readonly AutoMovieEngineXpbdJoint[],
): (
  contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
) => AutoMovieEngineXpbdWorld.IArticulationResponder {
  // An instant's impulse: no motor damps it.
  const factor: Factor = solveXpbdArticulationResponse.prepareFactor(0);

  return (contacts) => {
    const kept: AutoMovieEngineXpbdArticulation.IForest =
      solveXpbdArticulation.forest(joints);

    // Each tree a contact touches, prepared once for the pass, and the touched
    // tree of each body, by its handle.
    const touched: ITouched[] = [];
    const owners: (number | undefined)[] = [];
    for (const contact of contacts)
      for (const body of [contact.a.body, contact.b.body]) {
        const node: AutoMovieEngineXpbdArticulation.INode | undefined =
          kept.byHandle[body.handle];
        if (node === undefined || !body.dynamic) continue;
        const top: AutoMovieEngineXpbdArticulation.INode =
          AutoMovieEngineXpbdArticulation.root(node);
        if (owners[top.body.handle] !== undefined) continue;
        const prepared: IPrepared | null = build(top, factor);
        owners[top.body.handle] = touched.length;
        for (const { body: member } of prepared?.tree.states ?? [])
          owners[member.handle] = touched.length;
        touched.push({ prepared });
      }
    return {
      has: (body): boolean =>
        body.dynamic &&
        owners[body.handle] !== undefined &&
        touched[owners[body.handle]!]!.prepared !== null,
      respond: prepareRespond(factor, touched, owners),
    };
  };
}

/*
 * A tree's factor for an instant's impulse.
 */
type Factor = ReturnType<typeof solveXpbdArticulationResponse.prepareFactor>;

/*
 * A joint's placing of its child from its parent's present pose.
 */
export type XpbdJointPlace = (
  before: IXpbdJointRelation,
  changes: readonly number[],
) => void;

/*
 * A tree a contact touches, by its preparation: null once it cannot be
 * factored.
 */
interface ITouched {
  prepared: IPrepared | null;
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
export interface IXpbdJointRelation {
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
function build(
  top: AutoMovieEngineXpbdArticulation.INode,
  factor: Factor,
): IPrepared | null {
  const tree: AutoMovieEngineXpbdArticulation.ITree =
    solveXpbdArticulation.build(top);
  const factored: AutoMovieEngineXpbdArticulation.IFactor | null = factor(tree);
  if (factored === null) return null;
  return {
    tree,
    factored,
    coordinates: tree.edges.map(({ joint }): (number | null)[] => {
      const relative: IAutoMovieQuaternion = readXpbdJointRelation(joint);
      return joint.axes.map((axis): number | null => axis.coordinate(relative));
    }),
  };
}

/*
 * The response of the impulses' trees to the impulses acting together: one
 * propagation per impulse through its tree's factor, summed per tree, and the
 * row's generalised inverse mass read from the sum.
 */
function prepareRespond(
  factor: Factor,
  touched: readonly ITouched[],
  owners: readonly (number | undefined)[],
): (
  impulses: readonly AutoMovieEngineXpbdWorld.IPointImpulse[],
) => AutoMovieEngineXpbdWorld.IPointResponse | null {
  return (impulses) => {
    // Each impulse's tree; a body no prepared tree holds has none.
    const trees: number[] = [];
    const ready: IPrepared[] = [];
    for (const impulse of impulses) {
      const at: number | undefined = owners[impulse.body.handle];
      if (at === undefined) return null;
      const tree: IPrepared | null = touched[at]!.prepared;
      if (tree === null) return null;
      trees.push(at);
      ready.push(tree);
    }
    const states: number[] = impulses.map(
      (impulse: AutoMovieEngineXpbdWorld.IPointImpulse, i: number): number =>
        ready[i]!.tree.places[impulse.body.handle]!,
    );
    // Each touched tree's move, in the trees' order.
    const moves: (IMove | undefined)[] = touched.map((): undefined => undefined);
    impulses.forEach(
      (impulse: AutoMovieEngineXpbdWorld.IPointImpulse, i: number): void => {
        const response: AutoMovieEngineXpbdArticulation.IResponse =
          solveXpbdArticulationResponse.preparePropagate(
            ready[i]!.tree,
            ready[i]!.factored,
            false,
          )({
            state: states[i]!,
            impulse: AutoMovieEngineXpbdArticulation.spatialImpulse(
              AutoMovieEngineVector3.subtract(
                impulse.point,
                ready[i]!.tree.origin,
              ),
              impulse.direction,
            ),
          });
        const sum: IMove | undefined = moves[trees[i]!];
        moves[trees[i]!] =
          sum === undefined
            ? { change: response.change, rates: response.rates }
            : {
                change: add(sum.change, response.change),
                rates: add(sum.rates, response.rates),
              };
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
            moves[trees[i]!]!.change[states[i]!]!,
            AutoMovieEngineVector3.subtract(impulse.point, ready[i]!.tree.origin),
          ),
        );
      },
    );
    return {
      weight,
      limit: prepareLimit(factor, touched, moves),
      apply: prepareAdvance(touched, moves),
    };
  };
}

/*
 * Hold every free axis a move by a multiplier would carry onto or past one of
 * its bounds and factor its tree again; a tree that turns singular answers none
 * for the rest of the pass. True when any axis was newly held.
 */
function prepareLimit(
  factor: Factor,
  touched: readonly ITouched[],
  moves: readonly (IMove | undefined)[],
): (scale: number) => boolean {
  return (scale) => {
    let held: boolean = false;
    for (const [at, move] of moves.entries()) {
      if (move === undefined) continue;
      const tree: IPrepared = touched[at]!.prepared!;
      let newly: boolean = false;
      tree.tree.edges.forEach(
        (edge: AutoMovieEngineXpbdArticulation.IEdge, e: number): void =>
          edge.axes.forEach(
            (axis: AutoMovieEngineXpbdArticulation.IAxis, k: number): void => {
              const q: number | null = tree.coordinates[e]![k]!;
              if (
                axis.locked !== true &&
                q !== null &&
                edge.joint.axes[k]!.reaches(q + move.rates[e]![k]! * scale)
              ) {
                axis.locked = true;
                newly = true;
              }
            },
          ),
      );
      if (!newly) continue;
      const factored: AutoMovieEngineXpbdArticulation.IFactor | null =
        factor(tree.tree);
      if (factored === null) touched[at]!.prepared = null;
      else tree.factored = factored;
      held = true;
    }
    return held;
  };
}

/*
 * Take each tree's move by a multiplier in joint space: the root by its own
 * change, every other body placed by its joint's model at its new position
 * variables, parents first (Featherstone 2008, chapter 4: a body's pose is its
 * parent's composed with the joint transform `X_J(q)`), and each free
 * coordinate advanced by its rate.
 */
function prepareAdvance(
  touched: readonly ITouched[],
  moves: readonly (IMove | undefined)[],
): (scale: number) => void {
  return (scale) => {
    for (const [at, move] of moves.entries()) {
      if (move === undefined) continue;
      const tree: IPrepared = touched[at]!.prepared!;
      // The joints' present relations, read before any body moves.
      const before: IXpbdJointRelation[] = tree.tree.edges.map((edge) => relate(edge.joint));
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
      tree.tree.edges.forEach(({ joint }, e: number): void =>
        joint.place(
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
  };
}

/*
 * A joint's relation at the present poses.
 */
function relate(joint: AutoMovieEngineXpbdJoint): IXpbdJointRelation {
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
export function prepareXpbdJointPlace(
  joint: AutoMovieEngineXpbdJoint,
): XpbdJointPlace {
  const child: AutoMovieEngineXpbdBody = joint.child;
  const order: readonly IAutoMoviePhysicalJointAxis["axis"][] | undefined =
    joint.joint.order;
  const pf: IAutoMovieRigidTransform = joint.parentFrame();
  const cf: IAutoMovieRigidTransform = joint.childFrame();
  const fromChildFrame: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(cf.rotation);
  return (before, changes) => {
    if (!child.dynamic) return;
    let relative: IAutoMovieQuaternion;
    if (order !== undefined) {
      const angles: number[] = AutoMovieEnginePhysicalJointChart.nearest(
        joint.joint,
        before.relative,
      );
      const moved: number[] = [...angles];
      joint.axes.forEach((axis, k: number): void => {
        moved[axis.turn!]! += changes[k]!;
      });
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
      const directions: IAutoMovieVector3[] = joint.directions(before.relative);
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
    child.orientation = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            joint.parent.orientation,
            pf.rotation,
          ),
          relative,
        ),
        fromChildFrame,
      ),
    );
    child.center = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.add(anchor(joint.parent, pf.position), before.gap),
      AutoMovieEngineQuaternion.rotateVector(
        child.orientation,
        AutoMovieEngineVector3.subtract(cf.position, child.centerOfMass),
      ),
    );
  };
}

/*
 * Two equal-shaped arrays of rows added entry by entry.
 */
function add(left: number[][], right: number[][]): number[][] {
  return left.map((row: number[], i: number): number[] =>
    row.map((value: number, j: number): number => value + right[i]![j]!),
  );
}
