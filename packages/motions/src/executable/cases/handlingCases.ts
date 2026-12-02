import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBody } from "../../body/AutoMovieMotionHumanBody";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../everyday/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanGait } from "../../locomotion/AutoMovieMotionHumanGait";
import { prepareHumanGripAperture } from "../../compose/internal/prepareHumanGripAperture";
import { prepareHumanGripBones } from "../../compose/internal/humanGripBones";
import { prepareHumanGripFingers } from "../../compose/internal/humanGripFingers";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { MotionBodies } from "../internal/MotionBodies";
import type { humanPolygonMan } from "../internal/humanPolygonMan";
import { handoverCases } from "./handoverCases";
import { handshakeCases } from "./handshakeCases";

/*
 * Capture cases of the handling laws on the polygon man, for what the numeric
 * tests cannot show: whether a reach reads as reaching for a hand, whether the
 * fingers wrap the partner's hand, and whether the pump reads.
 *
 * - `handling-handshake-<pair>`: the handshake cases of `handshakeCases`.
 * - `handling-grasp-<body>`: the small woman, the average man and the tall man
 *   pick up a bottle (an upright 70 by 190 mm capsule) from a standing work
 *   surface 15 cm below their own elbow height, walk 0.6 m and put it on one 10
 *   cm below it, the two edges of Grandjean's band for light standing work
 *   (Fitting the Task to the Man: 10 to 15 cm below the elbow; a fixed 0.91 m
 *   counter lies below the tall man's standing reach, and these laws do not
 *   bend), the grip each time at 85 % of the arm's reach (upper arm and
 *   forearm) from the shoulder where the standing body actually holds it at the
 *   action's entry. Key frames at the start, 60 and 70 % of the reach,
 *   `gripClosed`, `lifted`, mid-carry, `placed` and the end. Boxes: the two
 *   surfaces (sand), the bottle where it starts (green) and where it ends
 *   (brown), drawn statically since an overlay does not move; trails: the right
 *   wrist (red) and the bottle's centre (green). Verdicts: peak aperture inside
 *   60-70 % of the transport, each digit within 2 mm of the bottle without
 *   entering it, the bottle within 1 mm of its grip through the carry, the put
 *   down's place and uprightness, ankle slip while handling, and the range of
 *   motion.
 * - `handling-handover-<giver>-<receiver>`: the small woman hands a bottle to the
 *   tall man, and an average man to another, standing at `handshake.gap`; key
 *   frames at the offer's start, `offered`, `gripClosed`, the shared hold,
 *   `release` and the end; the bottle's path is a trail and the chests'
 *   midpoint is marked. Verdicts: the release after the receiver's grip, the
 *   bottle's middle within 0.15 m of the chests' midpoint at the exchange, no
 *   jump of the bottle, the receiver's hold within 1 mm, no hand or forearm
 *   interpenetration beyond 10 mm (`HandOverlap`), ankle slip and the range of
 *   motion.
 * Parameter family: One case family (`handshake`, `grasp`, `handover`) or all when
 * absent.
 * Returns: The cases.
 */
export function handlingCases(
  family?: HandlingCasesFamily,
): IMotionCaptureCase[] {
  const out: IMotionCaptureCase[] = [];
  if (family === undefined || family === "handshake")
    out.push(...handshakeCases());
  if (family === undefined || family === "grasp")
    for (const name of ["f-small", "m-average", "m-tall"]) {
      const man: humanPolygonMan.IPolygonMan = MotionBodies.population(name);
      const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.create(
        man.body.skeleton,
        man.body.profile,
      );
      // The shoulders the pick up and the put down start from: the same stand
      // and walk performed without the bottle, read at each action's entry.
      const rehearsal: IAutoMovieMotionHumanPerformance.IView =
        new AutoMovieMotionHumanPerformance({
          seed: `handling-grasp-${name}`,
          performers: [
            {
              subject: "a",
              body,
              at: { x: 0, y: 0, z: 0 },
              yaw: 0,
              proficiency: { type: "level", level: "trained" },
            },
          ],
          props: [],
          composition: AutoMovieMotionHumanChain.subject("a")
            .play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 0.4 } })
            .play({ name: "walk", template: AutoMovieMotionHumanGait.walk, params: { to: { x: 0, y: 0, z: 0.6 } } }).node,
        });
      const rehearsed: ReturnType<typeof rehearsal.bones> =
        rehearsal.bones("a");
      function shoulderAt(t: number): IAutoMovieVector3 {
        return rehearsed(t)[AutoMovieEngineBoneIndex.rightUpperArm]!
          .worldPosition;
      }
      // The bottle stands so its grip, on the axis 0.095 m up, lies 85 % of
      // the arm's reach from the shoulder, the palm 0.035 m short of the axis.
      const reach: number =
        0.85 * (body.measure.upperArm + body.measure.forearm);
      function front(
        shoulder: IAutoMovieVector3,
        top: number,
      ): IAutoMovieVector3 {
        const drop: number = shoulder.y - top - 0.095;
        if (Math.abs(drop) >= reach)
          throw new Error(
            `handling-grasp-${name}: a surface at ${top.toFixed(3)} m lies beyond a standing reach`,
          );
        return {
          x: shoulder.x,
          y: top,
          z: shoulder.z + Math.sqrt(reach * reach - drop * drop) + 0.035,
        };
      }
      const elbow: number = body.measure.shoulderHeight - body.measure.upperArm;
      const desk: number = elbow - 0.15;
      const surface: number = elbow - 0.1;
      const place: IAutoMovieVector3 = front(shoulderAt(0.4), desk);
      const target: IAutoMovieVector3 = front(
        shoulderAt(rehearsal.end),
        surface,
      );

      const turn: IAutoMovieQuaternion = GRIP_FRAME;
      const bottle: IAutoMovieMotionHumanProp = {
        subject: "bottle",
        frame: {
          position: place,
          rotation: AutoMovieEngineQuaternion.identity(),
        },
        points: {},
        shapes: [
          {
            id: "glass",
            material: "glass",
            transform: {
              position: { x: 0, y: 0.095, z: 0 },
              rotation: AutoMovieEngineQuaternion.identity(),
            },
            kind: "capsule",
            radius: 0.035,
            halfLength: 0.06,
          },
        ],
        affordances: [
          {
            id: "handle",
            kind: "handle",
            frame: AutoMovieEngineTransform.of({ x: 0, y: 0.095, z: 0 }, turn),
            extent: null,
            grip: "power",
            aperture: 0.07,
          },
        ],
      };
      const performance: IAutoMovieMotionHumanPerformance.IView =
        new AutoMovieMotionHumanPerformance({
          seed: `handling-grasp-${name}`,
          performers: [
            {
              subject: "a",
              body,
              at: { x: 0, y: 0, z: 0 },
              yaw: 0,
              proficiency: { type: "level", level: "trained" },
            },
          ],
          props: [bottle],
          composition: AutoMovieMotionHumanChain.subject("a")
            .play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 0.4 } })
            .play({ name: "pickUp", template: AutoMovieMotionHumanHandling.pickUp, params: { prop: "bottle", handle: "handle", hand: "right" } })
            .play({ name: "walk", template: AutoMovieMotionHumanGait.walk, params: { to: { x: 0, y: 0, z: 0.6 } } })
            .play(AutoMovieMotionHumanHandling.putDownPlaying({ prop: "bottle", to: target, yaw: 0, hand: "right" }))
            .play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 0.4 } }).node,
        });
      const up = performance.segments("a").find((s) => s.name === "pickUp")!;
      const down = performance.segments("a").find((s) => s.name === "putDown")!;
      function at(segment: typeof up, event: string): number {
        return (
          segment.offset +
          segment.motion.events.find((e) => e.name === event)!.ratio *
            segment.motion.end
        );
      }
      const closed: number = at(up, "gripClosed");
      const placed: number = at(down, "placed");
      const bonesOf: ReturnType<typeof performance.bones> =
        performance.bones("a");
      const poseOf: ReturnType<typeof performance.pose> =
        performance.pose("a");
      const bottleAt: ReturnType<typeof performance.prop> =
        performance.prop("bottle");
      function centre(t: number): IAutoMovieVector3 {
        const f = bottleAt(t);
        return AutoMovieEngineVector3.add(
          f.position,
          AutoMovieEngineQuaternion.rotateVector(f.rotation, {
            x: 0,
            y: 0.095,
            z: 0,
          }),
        );
      }

      // Aperture: thumb to index tip, peaking inside the reach.
      let peak: number = -Infinity;
      let peakAt: number = up.entryTime;
      const apertureOf: ReturnType<typeof prepareHumanGripAperture> =
        prepareHumanGripAperture(body, "right");
      const fingersOf: ReturnType<typeof prepareHumanGripFingers> =
        prepareHumanGripFingers("right");
      for (let t: number = up.entryTime; t <= closed; t += 1 / 240) {
        const aperture: number = apertureOf(fingersOf(poseOf(t)));
        if (aperture > peak) {
          peak = aperture;
          peakAt = t;
        }
      }
      const share: number = (peakAt - up.entryTime) / (closed - up.entryTime);

      // Digits against the bottle's capsule at the grip.
      const bones = bonesOf(closed);
      const frame = bottleAt(closed);
      const gripBones: ReturnType<typeof prepareHumanGripBones> =
        prepareHumanGripBones("right");
      const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        {
          x: 0,
          y: 0.06,
          z: 0,
        },
      );
      const digits: readonly IAutoMovieMotionHumanGrip.Digit[] = [
        "Thumb",
        "Index",
        "Middle",
        "Ring",
        "Little",
      ];
      const gaps: number[] = digits.map(
        (digit: IAutoMovieMotionHumanGrip.Digit): number =>
          Math.min(
            ...gripBones(digit).map(
              (bone: AutoMovieHumanoidBone): number => {
                const r: IAutoMovieResolvedBone =
                  bones[AutoMovieEngineBoneIndex[bone]]!;
                const shape = body.profile.segments
                  .find((s) => s.bone === bone)!
                  .shapes.find((s) => s.kind === "capsule")!;
                const middle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
                  r.worldPosition,
                  AutoMovieEngineQuaternion.rotateVector(
                    r.worldRotation,
                    shape.transform.position,
                  ),
                );
                const along: IAutoMovieVector3 =
                  AutoMovieEngineQuaternion.rotateVector(
                    AutoMovieEngineQuaternion.multiply(
                      r.worldRotation,
                      shape.transform.rotation,
                    ),
                    {
                      x: 0,
                      y: shape.kind === "capsule" ? shape.halfLength : 0,
                      z: 0,
                    },
                  );
                return (
                  AutoMovieEngineMath.closestPointsBetweenSegments(
                    AutoMovieEngineVector3.subtract(middle, along),
                    AutoMovieEngineVector3.add(middle, along),
                    AutoMovieEngineVector3.subtract(centre(closed), axis),
                    AutoMovieEngineVector3.add(centre(closed), axis),
                  ).distance -
                  (shape.kind === "capsule" ? shape.radius : 0) -
                  0.035
                );
              },
            ),
          ),
      );

      // The carry: the bottle's offset in the hand from the grip to the placing.
      function offset(t: number): IAutoMovieVector3 {
        const hand: IAutoMovieResolvedBone =
          bonesOf(t)[AutoMovieEngineBoneIndex.rightHand]!;
        return AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(hand.worldRotation),
          AutoMovieEngineVector3.subtract(
            bottleAt(t).position,
            hand.worldPosition,
          ),
        );
      }
      let carried: number = 0;
      for (let t: number = closed; t <= placed; t += 1 / 24)
        carried = Math.max(
          carried,
          AutoMovieEngineVector3.distance(offset(t), offset(closed)),
        );

      // Put down, slip during the handling, range of motion.
      const rest = bottleAt(performance.end);
      const tilt: number =
        (Math.acos(
          Math.min(
            1,
            AutoMovieEngineQuaternion.rotateVector(rest.rotation, {
              x: 0,
              y: 1,
              z: 0,
            }).y,
          ),
        ) *
          180) /
        Math.PI;
      let slip: number = 0;
      for (const segment of [up, down])
        for (const foot of ["leftFoot", "rightFoot"] as const) {
          const index: number = AutoMovieEngineBoneIndex[foot];
          const from: IAutoMovieVector3 = bonesOf(segment.entryTime)[index]!
            .worldPosition;
          for (let t: number = segment.entryTime; t <= segment.end; t += 1 / 24)
            slip = Math.max(
              slip,
              AutoMovieEngineVector3.distance(
                bonesOf(t)[index]!.worldPosition,
                from,
              ),
            );
        }
      let overshoot: number = 0;
      const overshootOf: ReturnType<typeof everydayVerdicts.prepareOvershoot> =
        everydayVerdicts.prepareOvershoot();
      for (let t: number = 0; t <= performance.end; t += 1 / 24)
        for (const j of poseOf(t).joints)
          overshoot = Math.max(overshoot, overshootOf(j));
      const trail: IAutoMovieVector3[] = [];
      const path: IAutoMovieVector3[] = [];
      for (
        let t: number = up.entryTime;
        t <= performance.end;
        t += 1 / 48
      ) {
        trail.push(bonesOf(t)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition);
        path.push(centre(t));
      }
      out.push({
        name: `handling-grasp-${name}`,
        times: [
          { time: up.entryTime, label: "start" },
          {
            time: up.entryTime + 0.6 * (closed - up.entryTime),
            label: "reach 60 %",
          },
          {
            time: up.entryTime + 0.7 * (closed - up.entryTime),
            label: "reach 70 %",
          },
          { time: closed, label: "gripClosed" },
          { time: at(up, "lifted"), label: "lifted" },
          { time: (up.end + down.entryTime) / 2, label: "carry" },
          { time: placed, label: "placed" },
          { time: performance.end, label: "end" },
        ],
        performers: [
          {
            id: "a",
            body: man.body,
            pose: poseOf,
          },
        ],
        trails: [
          { color: 0xd04040, points: trail },
          { color: 0x4a8a5a, points: path },
        ],
        boxes: [
          {
            centre: { x: place.x, y: desk - 0.015, z: place.z },
            half: { x: 0.3, y: 0.015, z: 0.2 },
            color: 0xb8a888,
          },
          {
            centre: { x: target.x, y: surface - 0.015, z: target.z },
            half: { x: 0.3, y: 0.015, z: 0.2 },
            color: 0xb8a888,
          },
          {
            centre: centre(0),
            half: { x: 0.035, y: 0.095, z: 0.035 },
            color: 0x4a8a5a,
          },
          {
            centre: centre(performance.end),
            half: { x: 0.035, y: 0.095, z: 0.035 },
            color: 0x8a6a4a,
          },
        ],
        targets: [{ at: centre(closed), radius: 0.02, color: 0x40a040 }],
        verdicts: [
          {
            name: "peak aperture inside 60-70 % of the transport (Jeannerod 1984)",
            passed: share >= 0.6 && share <= 0.7,
            detail: `${(share * 100).toFixed(1)} % at ${(peak * 1000).toFixed(1)} mm`,
          },
          {
            name: "each digit within 2 mm of the bottle, none entering",
            passed: gaps.every(
              (g: number): boolean => g >= -0.001 && g <= 0.002,
            ),
            detail:
              gaps
                .map((g: number): string => `${(g * 1000).toFixed(1)}`)
                .join(", ") + " mm (thumb to little)",
          },
          {
            name: "the bottle within 1 mm of its grip through the carry",
            passed: carried <= 0.001,
            detail: `${(carried * 1000).toFixed(2)} mm`,
          },
          {
            name: "put down within 1 mm of its place",
            passed:
              AutoMovieEngineVector3.distance(rest.position, target) <= 0.001,
            detail: `${(AutoMovieEngineVector3.distance(rest.position, target) * 1000).toFixed(2)} mm`,
          },
          {
            name: "put down upright within 1 degree",
            passed: tilt <= 1,
            detail: `${tilt.toFixed(2)} deg`,
          },
          {
            name: "ankles move at most 5 mm while handling",
            passed: slip <= 0.005,
            detail: `${(slip * 1000).toFixed(2)} mm`,
          },
          {
            name: "every joint inside the default range of motion",
            passed: overshoot <= 1e-6,
            detail: `${overshoot.toFixed(4)} deg`,
          },
        ],
      });
    }
  if (family === undefined || family === "handover")
    out.push(...handoverCases());
  return out;
}

/*
 * The grip frame: +X up the bottle (the wrapped axis), +Y toward the performer.
 */
const GRIP_FRAME: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
  AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
  ),
);

/*
 * The alternatives of `HandlingCasesFamily`'s site.
 */
type HandlingCasesFamily = "handshake" | "grasp" | "handover";
