import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeQuadrupedBody } from "../AutoMovieArchetypeQuadrupedBody";
import { EquineBodyPose } from "./EquineBodyPose";
import type { EquineStanceRows } from "./EquineStanceRows";

/*
 * The support rules every stance row shares: hooves on their anchors, a limb
 * folded by a share of its turns, trunk shifts, and the weight transfer that
 * must precede releasing a hoof.
 *
 * Before a hoof leaves the floor the trunk carries the proxy centre of mass
 * (`EquineBodyPose`) at least `MARGIN` inside the triangle of the three hooves
 * that stay: the motion skill's rule that weight moves to the next support
 * before the current one is released, judged by the static-stability criterion
 * that the centre of mass projects inside the support.
 */
export namespace EquineStanceSupport {
  /*
   * A swinging hoof's anchor: the straight blend between its two placements,
   * raised by a half-sine lift. Turns and row gaits share this path; each cue
   * keeps its own blended or held trunk.
   * Parameter share: The swing's minimum-jerk share, from 0 to 1.
   * Parameter lift: Peak clearance at mid-swing, base model metres.
   */
  export function swingAnchor(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    share: number,
    lift: number,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.prepareLerp(from, to)(share),
      { x: 0, y: lift * Math.sin(Math.PI * share), z: 0 },
    );
  }

  /*
   * The stance standing still in a state. It lives below the row dispatcher
   * so the rows it dispatches to read it without importing the dispatcher.
   * Parameter state: The state.
   * Returns: Every hoof on its anchor under the state's trunk.
   */
  export function still(state: EquineStanceRows.IState): EquineBodyPose.IGoal {
    return {
      trunk: state.trunk,
      limbs: placed(state.anchors),
    };
  }

  /*
   * Four hooves on their anchors at zero fold.
   * Parameter anchors: Each hoof's terminal endpoint, base model space.
   * Returns: The four placed limbs.
   */
  export function placed(
    anchors: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieVector3>
    >,
  ): Record<AutoMovieArchetypeQuadrupedBody.Limb, EquineBodyPose.Limb> {
    function one(
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
    ): EquineBodyPose.IPlaced {
      return {
        kind: "placed",
        anchor: anchors[limb],
        fold: 0,
      };
    }
    return {
      leftFore: one("leftFore"),
      rightFore: one("rightFore"),
      leftHind: one("leftHind"),
      rightHind: one("rightHind"),
    };
  }

  /*
   * A limb folded from its release chain by a share of its turns.
   * Parameter chain: The chain at release, the trunk's frame.
   * Parameter turns: The full turns, degrees.
   * Parameter share: 0 at release to 1 fully folded.
   * Returns: The folded limb.
   */
  export function folded(
    chain: readonly IAutoMovieVector3[],
    turns: readonly [number, number, number, number],
    share: number,
  ): EquineBodyPose.IFolded {
    return {
      kind: "folded",
      chain,
      turns: [
        turns[0] * share,
        turns[1] * share,
        turns[2] * share,
        turns[3] * share,
      ],
    };
  }

  /*
   * A trunk motion followed by a translation.
   * Parameter motion: The motion.
   * Parameter shift: The translation, metres.
   * Returns: The shifted motion.
   */
  export function moved(
    motion: AutoMovieArchetypeFrame.IMotion,
    shift: IAutoMovieVector3,
  ): AutoMovieArchetypeFrame.IMotion {
    return {
      rotation: motion.rotation,
      translation: AutoMovieEngineVector3.add(motion.translation, shift),
    };
  }

  /*
   * The yaw of a trunk motion: the turn about the vertical that carries +Z onto
   * the trunk's forward direction projected on the floor.
   * Parameter motion: The trunk's motion.
   * Returns: The heading rotation; the identity for an unturned trunk.
   */
  export function heading(
    motion: AutoMovieArchetypeFrame.IMotion,
  ): IAutoMovieQuaternion {
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      motion.rotation,
      {
        x: 0,
        y: 0,
        z: 1,
      },
    );
    return AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
    );
  }

  /*
   * A vector authored in the horse's own frame (X to its left, Y up, Z forward)
   * carried into the base model's space by a trunk's heading.
   * Parameter motion: The trunk's motion.
   * Parameter vector: The vector in the horse's frame.
   * Returns: The vector in the base model's space.
   */
  export function along(
    motion: AutoMovieArchetypeFrame.IMotion,
    vector: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(heading(motion), vector);
  }

  /*
   * A point on a lifted hoof path between two places: their blend raised by a
   * half-sine of the given height.
   * Parameter from: The place at share 0, metres.
   * Parameter to: The place at share 1, metres.
   * Parameter share: The share.
   * Parameter height: The path's rise at its middle, metres.
   * Returns: The point.
   */
  export function arc(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    share: number,
    height: number,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.prepareLerp(from, to)(share),
      {
        x: 0,
        y: height * Math.sin(Math.PI * share),
        z: 0,
      },
    );
  }

  /*
   * Two trunk motions of one rotation blended by their translations.
   * Parameter from: The motion at share 0.
   * Parameter to: The motion at share 1.
   * Parameter share: The share.
   * Returns: The blended motion.
   */
  export function blend(
    from: AutoMovieArchetypeFrame.IMotion,
    to: AutoMovieArchetypeFrame.IMotion,
    share: number,
  ): AutoMovieArchetypeFrame.IMotion {
    return {
      rotation: to.rotation,
      translation: AutoMovieEngineVector3.prepareLerp(
        from.translation,
        to.translation,
      )(share),
    };
  }

  /*
   * The level shift carrying the proxy centre of mass `MARGIN` inside the
   * triangle of the other three hooves, or none when it is already there.
   * Parameter body: The prepared solver, for the rest centre of mass.
   * Parameter state: The stance before the release.
   * Parameter lifted: The hoof about to leave the floor.
   * Returns: The horizontal shift, metres.
   */
  export function transfer<Id extends string, D extends string>(
    body: EquineBodyPose.IPrepared<Id, D>,
    state: EquineStanceRows.IState,
    lifted: AutoMovieArchetypeQuadrupedBody.Limb,
  ): IAutoMovieVector3 {
    const centre: IAutoMovieVector3 = EquineBodyPose.point(
      state.trunk,
      body.centre,
    );
    const corners: IAutoMovieVector3[] =
      AutoMovieArchetypeQuadrupedBody.LIMBS.filter(
        (limb: AutoMovieArchetypeQuadrupedBody.Limb): boolean =>
          limb !== lifted,
      ).map(
        (limb: AutoMovieArchetypeQuadrupedBody.Limb): IAutoMovieVector3 =>
          state.anchors[limb],
      );
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      corners.reduce(
        (sum: IAutoMovieVector3, p: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(sum, p),
        { x: 0, y: 0, z: 0 },
      ),
      1 / 3,
    );
    let reach: number = 1;
    for (let k: number = 0; k < 3; k++) {
      const a: IAutoMovieVector3 = corners[k]!;
      const b: IAutoMovieVector3 = corners[(k + 1) % 3]!;
      function inward(p: IAutoMovieVector3): number {
        const ex: number = b.x - a.x;
        const ez: number = b.z - a.z;
        const side: number =
          ex * (middle.z - a.z) - ez * (middle.x - a.x) >= 0 ? 1 : -1;
        return (
          (side * (ex * (p.z - a.z) - ez * (p.x - a.x))) / Math.hypot(ex, ez)
        );
      }
      const inside: number = inward(middle);
      const there: number = inward(centre);
      if (there < MARGIN)
        reach = Math.min(reach, (inside - MARGIN) / (inside - there));
    }
    reach = Math.max(0, reach);
    return {
      x: middle.x + (centre.x - middle.x) * reach - centre.x,
      y: 0,
      z: middle.z + (centre.z - middle.z) * reach - centre.z,
    };
  }
}

/*
 * The proxy centre of mass's least distance inside the remaining supports
 * before a hoof leaves the floor, metres: authored.
 */
const MARGIN: number = 0.03;
