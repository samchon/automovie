import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootHeading } from "../../../posture/internal/humanFootHeading";
import { humanFrameForward } from "../../../posture/internal/humanFrameForward";
import { humanFrameTurn } from "../../../posture/internal/humanFrameTurn";
import { prepareHipJoints } from "../../../posture/internal/prepareHipJoints";
import { prepareHumanFootAt } from "../../../posture/internal/prepareHumanFootAt";
import { prepareHumanFootOffset } from "../../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootPivotPlacement } from "../../../posture/internal/prepareHumanFootPivotPlacement";
import { prepareHumanFootPoint } from "../../../posture/internal/prepareHumanFootPoint";
import { prepareHumanRangeLimit } from "../../../compose/internal/prepareHumanRangeLimit";
import { kneelPlace } from "./kneelPlace";
import { prepareKneelTrailingFoot } from "./prepareKneelTrailingFoot";

/*
 * The key states of a kneel, solved from the body: standing, the kneeling leg
 * stepped back, on one knee, on both knees and sitting back on the heels.
 *
 * Every place follows from the leg's two lengths and the knee's radius over the
 * floor. On one knee the kneeling knee touches the floor straight under its hip
 * joint with the thigh upright, and the front foot stays planted with its shank
 * upright, so the hips stand behind the front ankle by what the thigh's length
 * leaves after the height difference. A kneeling foot is tucked: it stands on
 * its toes straight behind its knee, heading the way the body faces so the leg
 * stays in one plane, as far back as puts the ankle a shank from the knee and
 * as steeply as puts the ankle at its dorsiflexion range. Where that pitch is
 * more than the toes extend, the toes hold their range and the foot's toe joint
 * rises by what keeps the toes' tip on the floor. Sitting back, each thigh
 * turns back about its knee until the knee flexes `SIT` degrees, the
 * high-flexion band measured in kneeling (141.6 degrees, Acker et al. 2011, J
 * Arthroplasty 26:319; up to 157 +- 6 in deep postures, Hemmerich et al. 2006,
 * J Orthop Res 24:770).
 */
export namespace kneelKeys {
  /*
   * A foot's place on the floor.
   */
  export interface IFoot {
    /*
     * The toes' joint, world metres.
     */
    at: IAutoMovieVector3;

    /*
     * Degrees about +Y.
     */
    heading: number;

    /*
     * Degrees; negative with the heel up.
     */
    pitch: number;

    /*
     * The toes' extension, degrees.
     */
    toes: number;

    /*
     * Whether the foot bears on the floor.
     */
    planted: boolean;
  }

  /*
   * A key state: the root and both feet.
   */
  export interface IKey {
    /*
     * The root, world metres.
     */
    root: IAutoMovieVector3;

    /*
     * The feet.
     */
    feet: Record<AutoMovieHumanSide, IFoot>;
  }

  /*
   * The solved key states and the frame they were solved in.
   */
  export interface IKeys {
    /*
     * Standing, stepped back, on one knee, then on both knees and sitting back
     * when asked.
     */
    keys: IKey[];

    /*
     * The heading's unit vector.
     */
    forward: IAutoMovieVector3;

    /*
     * The hip joints from the root.
     */
    rest: Record<AutoMovieHumanSide, IAutoMovieVector3>;

    /*
     * The root's place about which it turns as the hips sit back: the first
     * knee's, as the root.
     */
    pivot: IAutoMovieVector3;

    /*
     * The standing leg's length from hip joint to ankle as a share of the thigh
     * and the shank.
     */
    extension: number;
  }

  /*
   * Knee flexion sitting back on the heels, degrees (Acker et al. 2011; inside
   * the range table's 150).
   */
  export const SIT: number = 145;

  /*
   * Whether a foot keeps its floor point from one key to the next.
   * Parameter from: The foot in the first key.
   * Parameter to: The foot in the second key.
   * Returns: Whether the toe joint stays within `STILL` of its place.
   */
  export function still(from: IFoot, to: IFoot): boolean {
    return (
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(from.at, to.at),
      ) <= STILL
    );
  }

  /*
   * A foot tucked behind a knee that rests on the floor: on its toes straight
   * behind the knee, the ankle at its dorsiflexion range.
   * Parameter body: The body.
   * Parameter side: The leg.
   * Parameter kneeAt: The knee joint, world metres.
   * Parameter yaw: The heading the knee points along, degrees about +Y.
   * Parameter floor: The height of the toes' joint when the foot stands flat, world
   * metres.
   * Returns: The foot.
   */
  export function prepareTucked(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    kneeAt: IAutoMovieVector3,
    yaw: number,
    floor: number,
  ) => IFoot {
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const dorsiflexion: number = required(`${side}Foot`, "flexion");
    const extension: number = required(`${side}Toes`, "flexion");
    const toe: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        prepareHumanFootOffset(body, side, "toe")(),
        prepareHumanFootOffset(body, side, "mtp")(),
      ),
    );
    const pivotAt: ReturnType<typeof prepareHumanFootPivotPlacement> =
      prepareHumanFootPivotPlacement(body, side, {
        type: "socket",
        socket: "mtp",
      });
    return (
      kneeAt: IAutoMovieVector3,
      yaw: number,
      floor: number,
    ): IFoot => {
      const forward: IAutoMovieVector3 = humanFrameForward(yaw);
      function atPitch(pitch: number): (d: number) => IAutoMovieVector3 {
        const height: number =
          floor +
          toe * Math.sin((Math.max(0, pitch - extension) * Math.PI) / 180);
        return (d: number): IAutoMovieVector3 => ({
          ...AutoMovieEngineVector3.subtract(
            kneeAt,
            AutoMovieEngineVector3.scale(forward, d),
          ),
          y: height,
        });
      }
      function foot(d: number, pitch: number): IFoot {
        return {
          at: atPitch(pitch)(d),
          heading: yaw,
          pitch: -pitch,
          toes: Math.min(extension, pitch),
          planted: true,
        };
      }
      function ankle(at: IFoot): IAutoMovieVector3 {
        return pivotAt(at.at, at.heading, at.pitch).ankle;
      }
      function back(pitch: number): number {
        const at: (d: number) => IAutoMovieVector3 = atPitch(pitch);
        const pivot: ReturnType<ReturnType<typeof prepareHumanFootAt>> =
          prepareHumanFootAt(body, side, "mtp")(yaw, -pitch);
        // Forty halvings narrow a bracket under a metre to below a picometre,
        // past a double's resolution of a coordinate of a metre.
        let lo: number = 0;
        let hi: number = m.shank + m.footLength;
        for (let i: number = 0; i < 40; i++) {
          const mid: number = (lo + hi) / 2;
          if (
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(pivot(at(mid)).ankle, kneeAt),
            ) < m.shank
          )
            lo = mid;
          else hi = mid;
        }
        return (lo + hi) / 2;
      }
      // Six substitutions of the pitch for the slope it gives the shank. The
      // map contracts: a degree of pitch moves the ankle by the toe-joint-to-
      // ankle lever times a radian's share, about 0.12 m / 0.43 m of the
      // shank's slope, so each round shrinks the error to about 0.3 of the
      // last and six rounds take a 30 degree start below 0.03 degrees.
      let pitch: number = 90 - dorsiflexion;
      for (let i: number = 0; i < 6; i++) {
        const rise: number = ankle(foot(back(pitch), pitch)).y - kneeAt.y;
        pitch =
          90 -
          dorsiflexion +
          (Math.asin(Math.max(-1, Math.min(1, rise / m.shank))) * 180) /
            Math.PI;
      }
      return foot(back(pitch), pitch);
    };
  }

  /*
   * A root's circular path about a pivot from one place to another, as the hips
   * turn about the knees when the body sits back on its heels.
   * Parameter pivot: The pivot, world metres.
   * Parameter a: The root at progress 0.
   * Parameter b: The root at progress 1.
   * Returns: The root at a progress in [0, 1].
   */
  export function prepareTurn(
    pivot: IAutoMovieVector3,
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): (u: number) => IAutoMovieVector3 {
    const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(a, pivot);
    const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, pivot);
    const angle: number = Math.acos(
      Math.max(
        -1,
        Math.min(
          1,
          AutoMovieEngineVector3.dot(from, to) /
            (AutoMovieEngineVector3.length(from) *
              AutoMovieEngineVector3.length(to)),
        ),
      ),
    );
    if (angle < 1e-6) return (_u: number): IAutoMovieVector3 => a;
    const sine: number = Math.sin(angle);
    return (u: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        pivot,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(from, Math.sin((1 - u) * angle) / sine),
          AutoMovieEngineVector3.scale(to, Math.sin(u * angle) / sine),
        ),
      );
  }

  /*
   * The forward tilt of the pelvis that keeps the legs inside the hips'
   * extension range while a foot stands far behind: people lean the trunk
   * forward as they step back into a lunge, because the hip extends only about
   * 30 degrees against the pelvis.
   * Parameter body: The body.
   * Parameter hips: The hip joints, world metres.
   * Parameter ankles: The ankles, world metres.
   * Parameter forward: The heading's unit vector.
   * Returns: Degrees, never negative.
   */
  export function prepareLean(
    body: IAutoMovieMotionHumanBody,
    forward: IAutoMovieVector3,
  ): (
    hips: Record<AutoMovieHumanSide, IAutoMovieVector3>,
    ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  ) => number {
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    // The leg's lengths, their squares and the thigh's double, the same at
    // every read.
    const reach: number = m.thigh + m.shank;
    const thighSquare: number = m.thigh * m.thigh;
    const shankSquare: number = m.shank * m.shank;
    const thighDouble: number = 2 * m.thigh;
    // Each hip's extension range, the table's limit sign flipped.
    const ranges: Record<AutoMovieHumanSide, number> = {
      left: -required("leftUpperLeg", "extension"),
      right: -required("rightUpperLeg", "extension"),
    };
    return (
      hips: Record<AutoMovieHumanSide, IAutoMovieVector3>,
      ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
    ): number => {
      let most: number = -Infinity;
      for (const side of ["left", "right"] as const) {
        const range: number = ranges[side];
        const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          ankles[side],
          hips[side],
        );
        const length: number = Math.max(
          1e-6,
          Math.min(reach, AutoMovieEngineVector3.length(to)),
        );
        const line: number = Math.atan2(
          -AutoMovieEngineVector3.dot(to, forward),
          -to.y,
        );
        const inside: number = Math.acos(
          Math.max(
            -1,
            Math.min(
              1,
              (thighSquare + length * length - shankSquare) /
                (thighDouble * length),
            ),
          ),
        );
        most = Math.max(
          most,
          ((line - inside) * 180) / Math.PI - (range - SPARE),
        );
      }
      // A smooth maximum with zero: (x + sqrt(x^2 + w^2)) / 2 leaves x past the
      // corner and reaches w / 2 at it.
      return (most + Math.sqrt(most * most + ROUND * ROUND)) / 2;
    };
  }

  /*
   * Solve the key states.
   * Parameter body: The body.
   * Parameter standing: The standing posture the kneel starts from.
   * Parameter kind: On one knee, on both knees or sitting back.
   * Parameter k: The knee that goes down first.
   * Parameter at: The floor point that knee comes down on, world metres; the
   * reverse lunge's when absent.
   * Returns: The key states.
   */
  export function solve(
    body: IAutoMovieMotionHumanBody,
    standing: IAutoMovieMotionHumanPosture,
    kind: SolveKind,
    k: AutoMovieHumanSide,
    at?: IAutoMovieVector3,
  ): IKeys {
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const f: AutoMovieHumanSide = k === "left" ? "right" : "left";
    const yaw: number = standing.yaw;
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const forward: IAutoMovieVector3 = humanFrameForward(yaw);

    // Standing feet as toes' joints on the floor with their headings.
    function flat(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanFoot.IPlacement {
      const goal: IAutoMovieHumanLimbGoal = standing.limbs[`${side}Leg`]!;
      return {
        ankle: goal.point,
        rotation: goal.rotation ?? humanFrameTurn(yaw),
      };
    }
    const standingFeet: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = {
      left: flat("left"),
      right: flat("right"),
    };
    function stood(side: AutoMovieHumanSide): IFoot {
      const mtp: ReturnType<ReturnType<typeof prepareHumanFootPoint>> =
        prepareHumanFootPoint(body, side, "mtp")();
      return {
        at: mtp(standingFeet[side]),
        heading: humanFootHeading(standingFeet[side].rotation),
        pitch: 0,
        toes: 0,
        planted: true,
      };
    }
    const foot0: Record<AutoMovieHumanSide, IFoot> = {
      left: stood("left"),
      right: stood("right"),
    };
    function ankleOf(side: AutoMovieHumanSide, foot: IFoot): IAutoMovieVector3 {
      return prepareHumanFootPivotPlacement(body, side, {
        type: "socket",
        socket: "mtp",
      })(foot.at, foot.heading, foot.pitch).ankle;
    }

    // The kneeling height: the knee joint a shank radius over the floor, the
    // hip joint a thigh above it.
    const knee: number = m.shankRadius;
    const hipY: number = knee + m.thigh;
    const frontAnkle: IAutoMovieVector3 = standingFeet[f].ankle;
    const above: number = hipY - (frontAnkle.y + m.shank);
    const behind: number = Math.sqrt(
      Math.max(0, m.thigh * m.thigh - above * above),
    );
    const hipsAt: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
    const rest: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipsAt(
      { x: 0, y: 0, z: 0 },
      humanFrameTurn(yaw),
    );
    const standingHips: Record<AutoMovieHumanSide, IAutoMovieVector3> =
      hipsAt(standing.root, humanFrameTurn(yaw));
    const hipK: IAutoMovieVector3 = kneelPlace({
      body,
      hip: standingHips[k],
      front: frontAnkle,
      forward,
      behind,
      height: hipY,
      across: AutoMovieEngineVector3.subtract(rest[f], rest[k]),
      ...(at === undefined ? {} : { at }),
    });
    const rootKneel: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      hipK,
      rest[k],
    );

    const kneeK: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      hipK,
      AutoMovieEngineVector3.scale(up, m.thigh),
    );
    const backFoot: IFoot = prepareTucked(body, k)(kneeK, yaw, foot0[k].at.y);

    function feet(front: IFoot): IKey["feet"] {
      return f === "left"
        ? { left: front, right: backFoot }
        : { left: backFoot, right: front };
    }
    // A front foot the knee came down ahead of trails it on its toes.
    const trail: IFoot = prepareKneelTrailingFoot(body, f)(
      AutoMovieEngineVector3.add(rootKneel, rest[f]),
      foot0[f],
      forward,
    );
    const keys: IKey[] = [
      { root: standing.root, feet: foot0 },
      { root: rootKneel, feet: feet(trail) },
      { root: rootKneel, feet: feet(trail) },
    ];
    if (kind !== "one") {
      const secondFoot: IFoot = prepareTucked(body, f)(
        { ...AutoMovieEngineVector3.add(rootKneel, rest[f]), y: knee },
        yaw,
        foot0[f].at.y,
      );
      keys.push({ root: rootKneel, feet: feet(secondFoot) });
      if (kind === "sitBack") {
        // Only sitting back turns the thigh about the knee to SIT degrees.
        const shankDir: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(ankleOf(k, backFoot), kneeK),
        );
        const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.cross(shankDir, up),
        );
        const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.cross(across, shankDir),
        );
        const open: number = ((180 - SIT) * Math.PI) / 180;
        const hipSit: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          kneeK,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.scale(shankDir, Math.cos(open)),
              AutoMovieEngineVector3.scale(normal, Math.sin(open)),
            ),
            m.thigh,
          ),
        );
        keys.push({
          root: AutoMovieEngineVector3.subtract(hipSit, rest[k]),
          feet: feet(secondFoot),
        });
      }
    }
    return {
      keys,
      forward,
      rest,
      pivot: AutoMovieEngineVector3.subtract(kneeK, rest[k]),
      extension: Math.min(
        1,
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(frontAnkle, standingHips[f]),
        ) /
          (m.thigh + m.shank),
      ),
    };
  }

  /*
   * How far a toe joint may move between keys and still stand, metres: a
   * staying foot differs by round-off, a step by centimetres.
   */
  const STILL: number = 1e-4;

  /*
   * A range-table limit the kneel needs, signed degrees; throws when the table
   * has none.
   */
  function required(
    bone: Parameters<typeof prepareHumanRangeLimit>[0],
    motion: Parameters<ReturnType<typeof prepareHumanRangeLimit>>[0],
  ): number {
    const end: number | null = prepareHumanRangeLimit(bone)(motion);
    if (end === null) throw new Error(`${bone} has no ${motion} limit`);
    return end;
  }

  /*
   * How far short of the hip's extension range a thigh reaching behind is kept,
   * degrees (provisional).
   */
  const SPARE: number = 5;

  /*
   * The width over which `lean`'s corner at zero is rounded, degrees
   * (provisional).
   */
  const ROUND: number = 2;
}

/*
 * The alternatives of `SolveKind`'s site.
 */
type SolveKind = "one" | "both" | "sitBack";
