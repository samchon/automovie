import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import { AutoMovieArchetypeKerb } from "@automovie/archetypes";

import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../internal/object-affordances/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanSeatedTransitions } from "../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { AutoMovieMotionHumanStandingTransitions } from "../../templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { everydayCaseKit } from "./internal/everydayCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { stepOverCaptureVerdicts } from "./internal/stepOverCaptureVerdicts";

/*
 * The everyday posture cases.
 *
 * - `everyday-seat`: sit on a seat at the popliteal height, shift along it and
 *   rise. The hips move by the shift's `by` toward its side within 5 mm.
 * - `everyday-step`: the same 10 cm kerb at the same distance for every body.
 * - `everyday-bend` stays refused until the body `bend` action has a public
 *   template (#4862).
 *
 * Every played case also reports the standard everyday verdicts.
 */
export function everydayPostureCases(
  c: everydayCaseKit.IContext,
  wants: (name: string) => boolean,
): IMotionCaptureCase[] {
  const out: IMotionCaptureCase[] = [];
  if (wants("seat")) seat(c, out);
  if (wants("bend"))
    out.push(
      FamilyCaseKit.refused(
        `everyday-bend${c.suffix}`,
        "The bend action has no public template (#4862).",
      ),
    );
  if (wants("step")) step(c, out);
  return out;
}

/* Sit, shift by 5 cm toward the right and rise. */
function seat(c: everydayCaseKit.IContext, out: IMotionCaptureCase[]): void {
  const { body, man, suffix }: everydayCaseKit.IContext = c;
  const name: string = `everyday-seat${suffix}`;
  const by: number = 0.05;
  const performance: IAutoMovieMotionHumanPerformance.IView | null =
    FamilyCaseKit.attempt(out, name, () =>
      everydayCaseKit.one(
        c,
        AutoMovieMotionHumanChain.subject("a")
          .play({
            name: "sit",
            template: AutoMovieMotionHumanSeatedTransitions.sit,
            params: {
              seat: {
                at: {
                  x: 0,
                  y:
                    body.measure.ankleHeight +
                    body.measure.shank -
                    body.measure.thighRadius,
                  z: body.rest[AutoMovieGeometryBoneIndex.leftFoot]!.z - 0.1,
                },
                yaw: 0,
                depth: 0.45,
              },
            },
          })
          .play({
            name: "shift",
            template: AutoMovieMotionHumanSeatedTransitions.shift,
            params: { by, seatOff: 0.16, seatContact: 0.71, seconds: 0.9 },
          })
          .play({
            name: "rise",
            template: AutoMovieMotionHumanSeatedTransitions.rise,
            params: { seatOff: 0.9, standing: 2.15, seconds: 2.5 },
          }),
      ),
    );
  if (performance === null) return;
  const segments = performance.segments("a");
  const shift = segments.find((segment) => segment.name === "shift")!;
  const bones = performance.bones("a");
  const hipsAt = (t: number): number =>
    bones(t)[AutoMovieGeometryBoneIndex.hips]!.worldPosition.x;
  const before: number = hipsAt(shift.offset);
  const after: number = hipsAt(shift.end);
  // The performer faces +Z, so the right side is -X.
  const moved: number = before - after;
  out.push({
    name,
    times: FamilyCaseKit.times(
      performance,
      0.2,
      segments.flatMap((segment) => [
        [segment.offset, `${segment.name} start`] satisfies [number, string],
      ]),
    ),
    performers: [everydayCaseKit.figure(performance, "a", man)],
    verdicts: [
      {
        name: "the shift moves the hips by its distance within 5 mm",
        passed: Math.abs(moved - by) <= 0.005,
        detail: `${(moved * 1000).toFixed(1)} mm against ${by * 1000} mm`,
      },
      ...everydayVerdicts.standard(performance, "a", body),
    ],
  });
}

/* Step over a 10 cm kerb ahead with the default lead. */
function step(c: everydayCaseKit.IContext, out: IMotionCaptureCase[]): void {
  const { body, man, suffix }: everydayCaseKit.IContext = c;
  const name: string = `everyday-step${suffix}`;
  const kerb: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "kerb",
    requireArchetypeFixture(
      AutoMovieArchetypeKerb.create({ kind: "kerb", height: 0.1 }),
    ),
    { at: { x: 0, y: 0, z: 0.405 }, yaw: 180, fixed: true },
  );
  const edge: IAutoMovieAffordance = kerb.affordances!.find(
    ({ id }) => id === "edge",
  )!;
  const top: IAutoMovieAffordance = kerb.affordances!.find(
    ({ id }) => id === "top",
  )!;
  const performance: IAutoMovieMotionHumanPerformance.IView | null =
    FamilyCaseKit.attempt(out, name, () =>
      everydayCaseKit.perform(
        [[man, { x: 0, y: 0, z: 0 }, 0]],
        AutoMovieMotionHumanChain.subject("a").play({
          name: "stepOver",
          template: AutoMovieMotionHumanStandingTransitions.stepOver,
          params: { obstacle: "kerb" },
        }),
        [kerb],
      ),
    );
  if (performance === null) return;
  const events: [number, string][] = (
    ["leadToeOff", "leadContact", "trailToeOff", "trailContact"] as const
  ).map((event) => [everydayCaseKit.event(performance, "a", 0, event), event]);
  const ordered: boolean = events.every(
    ([time], i) => i === 0 || time > events[i - 1]![0],
  );
  out.push({
    name,
    times: FamilyCaseKit.times(performance, 0.1, events),
    performers: [everydayCaseKit.figure(performance, "a", man)],
    solids: [FamilyCaseKit.solid(performance, kerb, 0x767074)],
    verdicts: [
      {
        name: "the four crossing events occur in order",
        passed: ordered,
        detail: events
          .map(([time, label]) => `${label} ${time.toFixed(2)} s`)
          .join(", "),
      },
      ...stepOverCaptureVerdicts(performance, "a", {
        // The kerb faces the performer, so its own +Z points back at them.
        at: { x: 0, y: 0, z: 0.405 - edge.frame.translation.z },
        height: edge.frame.translation.y,
        depth: top.depth!,
      }),
      ...everydayVerdicts.standard(performance, "a", body),
    ],
  });
}
