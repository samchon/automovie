import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeEquineLibertyCue } from "../../animals/AutoMovieArchetypeEquineLibertyCue";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { QuadrupedBarrel } from "../quadruped-anatomy/QuadrupedBarrel";
import { EquineBodyPose } from "../equine-body-placement/EquineBodyPose";
import { EquineLibertyConstants } from "./EquineLibertyConstants";
import type { EquineStanceRows } from "../equine-footing/EquineStanceRows";
import { EquineStanceSupport } from "../equine-footing/EquineStanceSupport";

/*
 * The liberty cue poses as stance rows: the bow, the kneel and the sit.
 *
 * A knelt foreleg rests its carpus on the floor with the forearm upright and
 * the cannon and pastern lying back along the floor; the trunk pitches down
 * about the hips, in closed form, until the shoulder stands one forearm plus
 * `HUMERUS_DROP` of a humerus above the floor, so each humerus reaches its
 * elbow above the carpus. The bow kneels one foreleg and stretches the other
 * forward on its hoof to `STRETCH` of its length. The sit pitches the trunk up
 * about the shoulders, in closed form, until the hindquarters' rear rests on
 * the floor, the forelegs straight on their hooves the tail turned at its dock
 * to lie on the floor, and each hind leg tucked under it: the hock on the floor
 * under the hip, the stifle where the femur and tibia meet ahead of them, the
 * cannon and pastern lying forward along the floor. Every pose returns through
 * its exit; the hind hooves stay planted in the bow and kneel and the fore
 * hooves in the sit.
 */
export namespace EquineLibertyRows {
  /*
   * Whether a stance cue is a liberty row.
   * Parameter cue: The cue.
   * Returns: Whether `plan` owns it.
   */
  export function owns(
    cue: AutoMovieArchetypeEquineStanceCue.Cue,
  ): cue is AutoMovieArchetypeEquineLibertyCue.Row {
    return EquineLibertyConstants.KINDS.has(cue.kind);
  }

  /*
   * Plan one liberty row from a state.
   * Parameter body: The prepared solver.
   * Parameter start: The state it starts from.
   * Parameter cue: The row.
   * Returns: Its plan, returning to the start.
   */
  export function plan<Id extends string, D extends string>(
    body: EquineBodyPose.IPrepared<Id, D>,
    start: EquineStanceRows.IState,
    cue: AutoMovieArchetypeEquineLibertyCue.Row,
  ): EquineStanceRows.IPlan {
    const standing: AutoMovieArchetype<Id, D> = body.solve(
      EquineStanceSupport.still(start),
      AutoMovieArchetypeFrame.upright(EquineLibertyConstants.ZERO),
    );
    const heading: IAutoMovieQuaternion = EquineStanceSupport.heading(
      start.trunk,
    );
    const forward: IAutoMovieVector3 = EquineStanceSupport.along(start.trunk, {
      x: 0,
      y: 0,
      z: 1,
    });
    function flat(
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
    ): IAutoMovieVector3 {
      return AutoMovieEngineVector3.subtract(
        body.chains[limb][4]!,
        body.chains[limb][3]!,
      );
    }
    const floor: number =
      start.anchors.leftFore.y - body.sole("leftFore", flat("leftFore"));
    function middle(end: End): IAutoMovieVector3 {
      return EquineBodyPose.point(
        start.trunk,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            body.chains[`left${end}`][0]!,
            body.chains[`right${end}`][0]!,
          ),
          0.5,
        ),
      );
    }
    function pitched(
      degrees: number,
      pivot: IAutoMovieVector3,
    ): AutoMovieArchetypeFrame.IMotion {
      return AutoMovieArchetypeFrame.chain(
        EquineBodyPose.turn(
          degrees,
          0,
          pivot,
          EquineLibertyConstants.ZERO,
          heading,
        ),
        start.trunk,
      );
    }
    const target: Record<
      AutoMovieArchetypeQuadrupedBody.Limb,
      EquineBodyPose.Limb
    > = EquineStanceSupport.placed(start.anchors);
    let trunk: Trunk;
    let tail: number = 0;
    if (cue.kind === "sit") {
      const shoulders: IAutoMovieVector3 = middle("Fore");
      const quarters: QuadrupedBarrel.IBar = QuadrupedBarrel.posed(
        standing,
        "hindquarters",
      );
      const rear: IAutoMovieVector3 =
        AutoMovieEngineVector3.dot(quarters.from, forward) <
        AutoMovieEngineVector3.dot(quarters.to, forward)
          ? quarters.from
          : quarters.to;

      // The rounded rear end sits on the floor; its level lateral axis leaves the half-depth below its centre.
      const pitch: number = solvePitch(
        AutoMovieEngineVector3.subtract(rear, shoulders),
        forward,
        floor + quarters.section.halfDepth - shoulders.y,
        true,
      );
      trunk = (share: number): AutoMovieArchetypeFrame.IMotion =>
        pitched(pitch * share, shoulders);
      tail = lifted(standing, start.trunk, trunk(1), forward, floor);
      for (const limb of ["leftHind", "rightHind"] as const)
        target[limb] = tucked(
          body,
          standing,
          start,
          trunk(1),
          limb,
          forward,
          floor,
        );
    } else {
      const hips: IAutoMovieVector3 = middle("Hind");
      const shoulders: IAutoMovieVector3 = middle("Fore");
      const lengths: readonly number[] = segments(body.chains.leftFore);
      const lying: number = Math.max(
        radius(
          part(standing, AutoMovieArchetypeQuadrupedBody.BONES.leftFore[2]),
        ),
        radius(
          part(standing, AutoMovieArchetypeQuadrupedBody.BONES.leftFore[3]),
        ),
      );
      const pitch: number = solvePitch(
        AutoMovieEngineVector3.subtract(shoulders, hips),
        forward,
        floor +
          lying +
          lengths[1]! +
          EquineLibertyConstants.HUMERUS_DROP * lengths[0]! -
          hips.y,
        false,
      );
      trunk = (share: number): AutoMovieArchetypeFrame.IMotion =>
        pitched(pitch * share, hips);
      const kneeling: readonly Fore[] =
        cue.kind === "kneel"
          ? ["leftFore", "rightFore"]
          : [cue.side === "left" ? "rightFore" : "leftFore"];
      for (const limb of kneeling)
        target[limb] = kneel(body, trunk(1), limb, forward, floor + lying, -1);
      if (cue.kind === "bow") {
        const limb: Fore = `${cue.side}Fore`;
        const shoulder: IAutoMovieVector3 = EquineBodyPose.point(
          trunk(1),
          body.chains[limb][0]!,
        );
        const reach: number =
          EquineLibertyConstants.STRETCH *
          segments(body.chains[limb]).reduce(
            (sum: number, length: number): number => sum + length,
            0,
          );
        const ground: number = start.anchors[limb].y;
        const ahead: number = Math.sqrt(
          Math.max(0, reach * reach - (shoulder.y - ground) ** 2),
        );
        target[limb] = {
          kind: "placed",
          anchor: {
            ...AutoMovieEngineVector3.addScaled(shoulder, forward, ahead),
            y: ground,
          },
          fold: 0,
        };
      }
    }
    return {
      cue,
      start,
      end: start,
      keys: [0.5, 1],
      events: [{ label: `${cue.kind}On`, entry: true, time: 1 }],
      goal: prepareBlend(body, start, trunk, target, tail),
    };
  }

  /*
   * A knelt limb under a trunk: its middle joint (carpus or hock) on the floor
   * under an upright second bar, the cannon and pastern lying along the floor
   * back (`along` -1, a foreleg) or forward (`along` 1, a hind leg under a
   * sit).
   */
  function kneel<Id extends string, D extends string>(
    body: EquineBodyPose.IPrepared<Id, D>,
    trunk: AutoMovieArchetypeFrame.IMotion,
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
    forward: IAutoMovieVector3,
    height: number,
    along: number,
  ): EquineBodyPose.IPlaced {
    const lengths: readonly number[] = segments(body.chains[limb]);
    const shoulder: IAutoMovieVector3 = EquineBodyPose.point(
      trunk,
      body.chains[limb][0]!,
    );
    const elbow: number = height + lengths[1]!;
    const back: number = Math.sqrt(
      Math.max(0, lengths[0]! ** 2 - (shoulder.y - elbow) ** 2),
    );
    const carpus: IAutoMovieVector3 = {
      ...AutoMovieEngineVector3.addScaled(shoulder, forward, along * back),
      y: height,
    };
    return {
      kind: "placed",
      anchor: AutoMovieEngineVector3.addScaled(
        carpus,
        forward,
        along * (lengths[2]! + lengths[3]!),
      ),
      fold: EquineLibertyConstants.KNEEL_FOLD,
      direction: AutoMovieEngineVector3.scale(forward, along),
    };
  }

  /*
   * The least turn of the tail about its dock, degrees, that rests its tip on
   * the floor once the trunk has moved from one motion to another: the tip
   * circles the dock in the heading's sagittal plane, so its height is a cosine
   * of the turn, solved in closed form.
   */
  function lifted<Id extends string, D extends string>(
    standing: AutoMovieArchetype<Id, D>,
    from: AutoMovieArchetypeFrame.IMotion,
    to: AutoMovieArchetypeFrame.IMotion,
    forward: IAutoMovieVector3,
    floor: number,
  ): number {
    const tail: IAutoMovieModelPart = part(standing, "tail");
    const ends = bar(tail);
    function carry(point: IAutoMovieVector3): IAutoMovieVector3 {
      return EquineBodyPose.point(
        to,
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(from.rotation),
          AutoMovieEngineVector3.subtract(point, from.translation),
        ),
      );
    }
    const root: IAutoMovieVector3 = carry(ends[0]!);
    const tip: IAutoMovieVector3 = carry(ends[1]!);
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      tip,
      root,
    );
    const z: number = AutoMovieEngineVector3.dot(offset, forward);
    const length: number = Math.hypot(z, offset.y);
    const height: number = floor + radius(tail) - root.y;
    if (tip.y - radius(tail) >= floor) return 0;
    const alpha: number = Math.atan2(z, offset.y);
    const spread: number = Math.acos(
      Math.max(-1, Math.min(1, height / length)),
    );
    const turns: readonly number[] = [spread - alpha, -spread - alpha];
    const least: number = turns.reduce((best: number, each: number): number =>
      Math.abs(each) < Math.abs(best) ? each : best,
    );
    return (least * 180) / Math.PI;
  }

  /*
   * A hind leg tucked under a sit, folded from its chain at the start: the hock
   * on the floor under the hip, the stifle where the femur from the hip meets
   * the tibia from the hock ahead of them (two circles, closed form), the
   * cannon and pastern lying forward along the floor. Each bar's wanted
   * direction in the trunk's frame becomes the turns that carry the start
   * chain's bars onto it, so the joints land where the geometry puts them.
   */
  function tucked<Id extends string, D extends string>(
    body: EquineBodyPose.IPrepared<Id, D>,
    standing: AutoMovieArchetype<Id, D>,
    start: EquineStanceRows.IState,
    trunk: AutoMovieArchetypeFrame.IMotion,
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
    forward: IAutoMovieVector3,
    floor: number,
  ): EquineBodyPose.IFolded {
    const lengths: readonly number[] = segments(body.chains[limb]);
    const hip: IAutoMovieVector3 = EquineBodyPose.point(
      trunk,
      body.chains[limb][0]!,
    );
    const bars: readonly IAutoMovieModelPart[] =
      AutoMovieArchetypeQuadrupedBody.BONES[limb].map(
        (id: AutoMovieArchetypeQuadrupedBody.Bone): IAutoMovieModelPart =>
          part(standing, id),
      );

    // The stifle over a hock at a height: the upper intersection of the femur's circle about the hip and the tibia's about the hock.
    function stifleAt(height: number): IAutoMovieVector3 {
      const rise: number = hip.y - height;
      const up: number =
        (lengths[1]! ** 2 - lengths[0]! ** 2 + rise * rise) / (2 * rise);
      const ahead: number = Math.sqrt(Math.max(0, lengths[1]! ** 2 - up * up));
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.addScaled({ ...hip, y: height }, forward, ahead),
        { x: 0, y: up, z: 0 },
      );
    }

    // The hock rests where the lowest of the bars meeting there touches the floor: the level cannon and pastern by their radii, the sloping tibia by its own drop; `SETTLE` closed-form corrections settle the tibia's slope, each moving the hock by the change of its drop.
    const level: number = floor + Math.max(radius(bars[2]!), radius(bars[3]!));
    let height: number = level;
    for (let pass: number = 0; pass < EquineLibertyConstants.SETTLE; pass++) {
      const slope: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          { ...hip, y: height },
          stifleAt(height),
        ),
      );
      height = Math.max(level, floor + drop(bars[1]!, slope));
    }
    const hock: IAutoMovieVector3 = { ...hip, y: height };
    const stifle: IAutoMovieVector3 = stifleAt(height);
    const wanted: readonly IAutoMovieVector3[] = [
      AutoMovieEngineVector3.subtract(stifle, hip),
      AutoMovieEngineVector3.subtract(hock, stifle),
      forward,
      forward,
    ];

    // In the trunk's frame each bar's sagittal angle from straight down, positive forward; a turn swings the distal end back.
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      trunk.rotation,
    );
    function angle(v: IAutoMovieVector3): number {
      return Math.atan2(v.z, -v.y);
    }
    const chain: readonly IAutoMovieVector3[] = body.chain(limb, start.trunk, {
      kind: "placed",
      anchor: start.anchors[limb],
      fold: 0,
    });
    const turns: number[] = [];
    let applied: number = 0;
    for (let k: number = 0; k < 4; k++) {
      const from: number = angle(
        AutoMovieEngineVector3.subtract(chain[k + 1]!, chain[k]!),
      );
      const to: number = angle(
        AutoMovieEngineQuaternion.rotateVector(inverse, wanted[k]!),
      );
      const turn: number = ((from - to) * 180) / Math.PI - applied;
      turns.push(turn);
      applied += turn;
    }
    return {
      kind: "folded",
      chain,
      turns: [turns[0]!, turns[1]!, turns[2]!, turns[3]!],
    };
  }

  /*
   * The pose at a share between the start and the target: the trunk turned and
   * moved by the share, each placed hoof on a lifted path with its fold and
   * direction blended, folded limbs tucked by twice the share.
   */
  function prepareBlend<Id extends string, D extends string>(
    body: EquineBodyPose.IPrepared<Id, D>,
    start: EquineStanceRows.IState,
    trunk: Trunk,
    target: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, EquineBodyPose.Limb>
    >,
    tail: number,
  ): (share: number) => EquineBodyPose.IGoal {
    const { share: eased }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const feet: Record<AutoMovieArchetypeQuadrupedBody.Limb, EquineBodyPose.Limb> =
      EquineStanceSupport.placed(start.anchors);
    function prepareLimb(
      limb: AutoMovieArchetypeQuadrupedBody.Limb,
    ): (share: number, stepped: number) => EquineBodyPose.Limb {
      const goal: EquineBodyPose.Limb = target[limb];
      if (goal.kind === "folded")
        return (share: number): EquineBodyPose.IFolded =>
          EquineStanceSupport.folded(goal.chain, goal.turns, eased(Math.max(0, Math.min(1, 2 * share))));
      if (AutoMovieEngineVector3.distance(goal.anchor, start.anchors[limb]) === 0)
        return (): EquineBodyPose.Limb => feet[limb];
      const flat: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        body.chains[limb][4]!,
        body.chains[limb][3]!,
      );
      const arc: (share: number) => IAutoMovieVector3 =
        EquineStanceSupport.prepareArc(start.anchors[limb], goal.anchor, 0.05);
      const turn: (share: number) => IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.prepareSlerp(
          { x: 0, y: 0, z: 0, w: 1 },
          AutoMovieEngineMath.rotationBetween(flat, goal.direction ?? flat),
        );
      return (_share: number, stepped: number): EquineBodyPose.IPlaced => ({
        kind: "placed",
        anchor: arc(stepped),
        fold: goal.fold * stepped,
        direction: AutoMovieEngineQuaternion.rotateVector(turn(stepped), flat),
      });
    }
    const leftFore: ReturnType<typeof prepareLimb> = prepareLimb("leftFore");
    const rightFore: ReturnType<typeof prepareLimb> = prepareLimb("rightFore");
    const leftHind: ReturnType<typeof prepareLimb> = prepareLimb("leftHind");
    const rightHind: ReturnType<typeof prepareLimb> = prepareLimb("rightHind");
    return (share: number): EquineBodyPose.IGoal => {
      const s: number = eased(Math.max(0, Math.min(1, share)));
      const limbs: EquineBodyPose.IGoal["limbs"] = {
        leftFore: leftFore(share, s),
        rightFore: rightFore(share, s),
        leftHind: leftHind(share, s),
        rightHind: rightHind(share, s),
      };
      return { trunk: trunk(s), limbs, tail: tail * s };
    };
  }

  /*
   * The pitch, degrees, that brings a point at an offset from its pivot to a
   * height above the pivot: nose-up when `up`, else nose-down.
   */
  function solvePitch(
    offset: IAutoMovieVector3,
    forward: IAutoMovieVector3,
    height: number,
    up: boolean,
  ): number {
    const z: number = AutoMovieEngineVector3.dot(offset, forward);
    const y: number = offset.y;
    const length: number = Math.hypot(z, y);
    const alpha: number = Math.atan2(z, y);
    const spread: number = Math.acos(
      Math.max(-1, Math.min(1, height / length)),
    );
    return ((up ? alpha + spread : alpha - spread) * 180) / Math.PI;
  }

  /*
   * A model's part by id.
   */
  function part<Id extends string, D extends string>(
    model: AutoMovieArchetype<Id, D>,
    id: string,
  ): IAutoMovieModelPart {
    return model.parts.find(
      (each: IAutoMovieModelPart): boolean => each.id === id,
    )!;
  }

  /*
   * How far a bar part reaches below its end along a direction: a capsule's
   * radius, a cylinder's rim.
   */
  function drop(
    part: IAutoMovieModelPart,
    direction: IAutoMovieVector3,
  ): number {
    return part.geometry.type === "primitive" &&
      part.geometry.shape.type === "cylinder"
      ? part.geometry.shape.radius * Math.hypot(direction.x, direction.z)
      : radius(part);
  }

  /*
   * A bar part's radius.
   */
  function radius(part: IAutoMovieModelPart): number {
    return part.geometry.type === "primitive" &&
      (part.geometry.shape.type === "capsule" ||
        part.geometry.shape.type === "cylinder")
      ? part.geometry.shape.radius
      : 0;
  }

  /*
   * A bar part's two ends.
   */
  function bar(part: IAutoMovieModelPart): readonly IAutoMovieVector3[] {
    const height: number =
      part.geometry.type === "primitive" &&
      (part.geometry.shape.type === "capsule" ||
        part.geometry.shape.type === "cylinder")
        ? part.geometry.shape.height
        : 0;
    const half: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      part.transform!.rotation,
      { x: 0, y: height / 2, z: 0 },
    );
    return [
      AutoMovieEngineVector3.subtract(part.transform!.translation, half),
      AutoMovieEngineVector3.add(part.transform!.translation, half),
    ];
  }

  /*
   * A chain's four bar lengths.
   */
  function segments(chain: readonly IAutoMovieVector3[]): readonly number[] {
    return [0, 1, 2, 3].map((k: number): number =>
      AutoMovieEngineVector3.distance(chain[k]!, chain[k + 1]!),
    );
  }
}
type End = EquineLibertyConstants.End;
type Trunk = EquineLibertyConstants.Trunk;

type Fore = EquineLibertyConstants.Fore;
