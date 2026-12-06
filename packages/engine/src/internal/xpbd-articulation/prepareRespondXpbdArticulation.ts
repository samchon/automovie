import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { AutoMovieEngineXpbdMath } from "../../physics/AutoMovieEngineXpbdMath";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import type { IXpbdJointRelation } from "../xpbd-joint/IXpbdJointRelation";
import { readXpbdJointAnchor } from "../xpbd-joint/readXpbdJointAnchor";
import { prepareXpbdArticulationFactor } from "./prepareXpbdArticulationFactor";
import { prepareXpbdArticulationPropagation } from "./prepareXpbdArticulationPropagation";
import { readXpbdArticulationPointChange } from "./readXpbdArticulationPointChange";
import { readXpbdSpatialImpulse } from "./readXpbdSpatialImpulse";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

/**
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
 * (`AutoMovieEngineXpbdWorld.IPointResponse.limit`), so a contact never carries a joint
 * past its limit; an axis once held stays held for the pass. The move is taken
 * in joint space: the root by its change and every other body placed from its
 * parent by the joint transform at the moved coordinates (`place`).
 * Returns: The responder for one position pass over the current forest and its
 * contacts; only the trees they touch are prepared.
 */
export function prepareRespondXpbdArticulation(): (
  kept: AutoMovieEngineXpbdArticulation.IForest,
  contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
) => AutoMovieEngineXpbdWorld.IArticulationResponder {
  // An instant's impulse: no motor damps it.
  const factor: Factor = prepareXpbdArticulationFactor(0);
  return (kept, contacts) => {
    // Each tree a contact touches, prepared once for the pass, and the touched
    // tree of each body, by its handle.
    const touched: ITouched[] = [];
    const owners: (number | undefined)[] = [];
    for (const contact of contacts)
      for (const body of [contact.a.body, contact.b.body]) {
        const top: AutoMovieEngineXpbdArticulation.INode | undefined =
          kept.rootsByHandle[body.handle];
        if (top === undefined || !body.dynamic) continue;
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

/**
 * A tree's factor for an instant's impulse.
 */
type Factor = ReturnType<typeof prepareXpbdArticulationFactor>;

/**
 * A tree a contact touches, by its preparation: null once it cannot be
 * factored.
 */
interface ITouched {
  prepared: IPrepared | null;
}

/**
 * A tree built and factored for one position pass.
 */
interface IPrepared {
  /**
   * The tree.
   */
  tree: AutoMovieEngineXpbdArticulation.ITree;

  /**
   * Propagation at `h = 0`, with the axes held so far.
   */
  propagate: ReturnType<typeof prepareXpbdArticulationPropagation>;

  /**
   * Each edge's free coordinates as the pass has moved them
   * (`readXpbdJointCoordinate`); none for an axis with no coordinate of its
   * own.
   */
  coordinates: (number | null)[][];
}

/**
 * A response's velocity changes and joint rates, per unit multiplier.
 */
interface IMove {
  /**
   * Each state's spatial velocity change.
   */
  change: number[][];

  /**
   * Each edge's free-axis rate changes.
   */
  rates: number[][];
}

/**
 * Build and factor one tree for a position pass; none when singular.
 */
function build(
  top: AutoMovieEngineXpbdArticulation.INode,
  factor: Factor,
): IPrepared | null {
  const tree: AutoMovieEngineXpbdArticulation.ITree =
    top.readTree!();
  const factored: AutoMovieEngineXpbdArticulation.IFactor | null = factor(tree);
  if (factored === null) return null;
  return {
    tree,
    propagate: prepareXpbdArticulationPropagation(
      tree,
      factored,
      false,
    ),
    coordinates: tree.edges.map(({ joint }): (number | null)[] => {
      const relative: IAutoMovieQuaternion = joint.relation();
      const angles: readonly number[] | undefined =
        joint.axes.length > 0 && joint.joint.range === undefined
          ? joint.chart?.nearest(relative)
          : undefined;
      return joint.axes.map((axis): number | null =>
        axis.coordinate(relative, angles),
      );
    }),
  };
}

/**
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
    const rows: {
      at: number;
      tree: IPrepared;
      state: number;
      arm: IAutoMovieVector3;
      direction: IAutoMovieVector3;
    }[] = [];
    for (const impulse of impulses) {
      const at: number | undefined = owners[impulse.body.handle];
      if (at === undefined) return null;
      const tree: IPrepared | null = touched[at]!.prepared;
      if (tree === null) return null;
      rows.push({
        at,
        tree,
        state: tree.tree.places[impulse.body.handle]!,
        arm: subtractVector3(impulse.point, tree.tree.origin),
        direction: impulse.direction,
      });
    }
    // Each touched tree's move, in the trees' order.
    const moves: (IMove | undefined)[] = touched.map(
      (): undefined => undefined,
    );
    for (const { at, tree, state, arm, direction } of rows) {
      const response: AutoMovieEngineXpbdArticulation.IResponse = tree.propagate(
        {
          state,
          impulse: readXpbdSpatialImpulse(
            arm,
            direction,
          ),
        },
      );
      const sum: IMove | undefined = moves[at];
      moves[at] =
        sum === undefined
          ? { change: response.change, rates: response.rates }
          : {
              change: add(sum.change, response.change),
              rates: add(sum.rates, response.rates),
            };
    }

    // The row's generalised inverse mass: each impulse's direction against the
    // displacement of its point under all of them.
    let weight: number = 0;
    for (const { at, state, arm, direction } of rows)
      weight += dotVector3(
        direction,
        readXpbdArticulationPointChange(
          moves[at]!.change[state]!,
          arm,
        ),
      );
    return {
      weight,
      limit: prepareLimit(factor, touched, moves),
      apply: prepareAdvance(touched, moves),
    };
  };
}

/**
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
      else
        tree.propagate = prepareXpbdArticulationPropagation(
          tree.tree,
          factored,
          false,
        );
      held = true;
    }
    return held;
  };
}

/**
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
      const before: IXpbdJointRelation[] = tree.tree.edges.map(
        (edge) => relate(edge.joint),
      );
      const c: number[] = move.change[0]!;
      const top: AutoMovieEngineXpbdBody = tree.tree.states[0]!.body;
      AutoMovieEngineXpbdMath.displace(
        top,
        scaleVector3(
          readXpbdArticulationPointChange(
            c,
            subtractVector3(top.center, tree.tree.origin),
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

/**
 * A joint's relation at the present poses.
 */
function relate(joint: AutoMovieEngineXpbdJoint): IXpbdJointRelation {
  return {
    relative: joint.relation(),
    gap: subtractVector3(
      readXpbdJointAnchor(joint.child, joint.childFrame().position),
      readXpbdJointAnchor(joint.parent, joint.parentFrame().position),
    ),
  };
}

/**
 * Two equal-shaped arrays of rows added entry by entry.
 */
function add(left: number[][], right: number[][]): number[][] {
  return left.map((row: number[], i: number): number[] =>
    row.map((value: number, j: number): number => value + right[i]![j]!),
  );
}
