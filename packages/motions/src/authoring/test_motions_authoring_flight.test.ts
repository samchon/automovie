import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { makeRng } from "../../../../tooling/test-runner/src/support/engine/makeRng";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The flight owner solves a ballistic take-off in closed form and moves the
 * root along its parabola.
 *
 * Scenarios:
 *
 * 1. `solve` with an apex: the vertical speed reaches exactly the apex
 *    (`vy² / 2g`), and the projectile arrives on descent or right at the apex.
 *    A body-relative apex uses the thigh and shank's combined length.
 * 2. `solve` with a time: the projectile arrives at `end` after exactly that
 *    time.
 * 3. `solve` refuses neither or both of apex and time and a non-positive one
 *    with `parameter`, and an apex below the rise with `reach`.
 * 4. `arc` leaves its take-off point with the declared rate and descends at
 *    the rate given by gravity. Its peak is at `vy / g`. Zero gravity coasts.
 * 5. `arc` records zero momentum-carrying flights,
 *    emits `land` at `end` only with `land`, refuses a landing it misses by
 *    more than a centimetre, and refuses an end before the take-off and a
 *    negative gravity. Without a velocity, it solves the projectile from the
 *    posture before it at take-off to where that posture holds the root at
 *    `end`.
 * 6. The inherited attitude includes a short keyed turn and return. A jump
 *    during the arc is refused. At the end the landing takes over, even when
 *    the arc spans adjacent representable seconds.
 * 7. Two reads of the same second agree exactly in either order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the closed forms, the refusals, the flight record and determinism.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the owner's solves and parts and evaluates their prepared postures and refusals.
 * @evidence contracts/development/testing.md#independent-expectations Positions and rates follow the drag-free projectile equations. The rotation hits its authored yaw at a named key. The interior jump exceeds the angular bound on either side of any continuous curve.
 */
export async function test_motions_authoring_flight(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: {
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: body.relaxed,
        limbs: {},
      },
    },
  );
  const g: number = AutoMovieEngineGravity.STANDARD;
  const world = (position: IAutoMovieVector3): IAutoMovieMotionFrameTarget => ({
    type: "world",
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const projectile = (
    from: IAutoMovieVector3,
    v: IAutoMovieVector3,
    t: number,
  ): IAutoMovieVector3 => ({
    x: from.x + v.x * t,
    y: from.y + v.y * t - (g * t * t) / 2,
    z: from.z + v.z * t,
  });

  // 1 and 2: seeded pairs of points, each solved by apex and by time.
  const rng: () => number = makeRng(4331);
  let apexHolds: boolean = true;
  let timeHolds: boolean = true;
  for (let i: number = 0; i < 16; ++i) {
    const from: IAutoMovieVector3 = {
      x: rng() * 4 - 2,
      y: 0.8 + rng() * 0.6,
      z: rng() * 4 - 2,
    };
    const to: IAutoMovieVector3 = {
      x: rng() * 4 - 2,
      y: 0.5 + rng() * 2.6,
      z: rng() * 4 - 2,
    };
    const apex: number = Math.max(0, to.y - from.y) + 0.05 + rng() * 0.8;
    const byApex: IAutoMovieMotionHumanFlight.ISolved =
      AutoMovieMotionHumanFlight.solve(context, {
        start: world(from),
        end: world(to),
        apex,
      });
    apexHolds &&=
      byApex.velocity.y - g * byApex.duration < 0 &&
      nclose((byApex.velocity.y * byApex.velocity.y) / (2 * g), apex, 1e-9) &&
      vclose(projectile(from, byApex.velocity, byApex.duration), to, 1e-9);
    const seconds: number = 0.3 + rng() * 0.9;
    const byTime: IAutoMovieMotionHumanFlight.ISolved =
      AutoMovieMotionHumanFlight.solve(context, {
        start: world(from),
        end: world(to),
        duration: seconds,
      });
    timeHolds &&=
      nclose(byTime.duration, seconds, 1e-12) &&
      vclose(projectile(from, byTime.velocity, seconds), to, 1e-9);
  }
  TestValidator.predicate(
    "an apex-solved flight peaks at the apex and arrives at the target",
    apexHolds,
  );
  TestValidator.predicate(
    "a time-solved flight arrives at the target after that time",
    timeHolds,
  );

  // 3: the solve's refusals.
  function refusal(build: () => unknown): readonly [string, string] | null {
    const caught: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      build,
    );
    return caught === null ? null : [caught.kind, caught.axis];
  }
  const low: IAutoMovieMotionFrameTarget = world({ x: 0, y: 1, z: 0 });
  const hop: IAutoMovieMotionHumanFlight.ISolved = AutoMovieMotionHumanFlight.solve(
    context,
    {
      start: low,
      end: low,
      apex: { type: "leg-length", share: 0.25 },
    },
  );
  const measuredApex: number = (body.measure.thigh + body.measure.shank) / 4;
  TestValidator.predicate(
    "a leg-scaled hop rises a quarter of the thigh and shank length",
    nclose(hop.velocity.y ** 2 / (2 * g), measuredApex, 1e-12) &&
      nclose(hop.duration, 2 * hop.velocity.y / g, 1e-12),
  );
  const rim: IAutoMovieMotionFrameTarget = world({ x: 0, y: 3.05, z: 1 });
  const atApex: IAutoMovieMotionHumanFlight.ISolved =
    AutoMovieMotionHumanFlight.solve(context, {
      start: low,
      end: rim,
      apex: 3.05 - 1,
    });
  TestValidator.predicate(
    "an arrival at the apex occurs at zero vertical speed",
    nclose(atApex.velocity.y - g * atApex.duration, 0, 1e-12) &&
      vclose(
        projectile({ x: 0, y: 1, z: 0 }, atApex.velocity, atApex.duration),
        { x: 0, y: 3.05, z: 1 },
        1e-12,
      ),
  );
  TestValidator.equals(
    "solve refuses neither or both, a non-positive value and an apex below the rise",
    [
      refusal(() =>
        AutoMovieMotionHumanFlight.solve(context, { start: low, end: rim }),
      ),
      refusal(() =>
        AutoMovieMotionHumanFlight.solve(context, {
          start: low,
          end: rim,
          apex: 3,
          duration: 1,
        }),
      ),
      refusal(() =>
        AutoMovieMotionHumanFlight.solve(context, {
          start: low,
          end: rim,
          duration: 0,
        }),
      ),
      refusal(() =>
        AutoMovieMotionHumanFlight.solve(context, {
          start: low,
          end: rim,
          apex: 1,
        }),
      ),
    ],
    [
      ["parameter", "apex"],
      ["parameter", "apex"],
      ["parameter", "seconds"],
      ["reach", "apex"],
    ],
  );

  // 4: the arc's root.
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "wait", length: 0.25, fixed: true, event: false },
        { name: "airborne", length: 0.04, fixed: true },
        { name: "turn", length: 0.04, fixed: true },
        { name: "crest", length: 0.04, fixed: true },
        { name: "square", length: 0.48 - Number.EPSILON / 2, fixed: true },
        { name: "arrival", length: Number.EPSILON / 2, fixed: true },
        { name: "contact", length: 0.2, fixed: true },
        { name: "release", length: 0.4, fixed: true },
      ],
    });
  const start: number = phases.time("airborne");
  const contact: number = phases.time("contact");
  const velocity: IAutoMovieVector3 = { x: 0.4, y: 2.2, z: 1.1 };
  function prepared(
    base: IAutoMovieMotionHumanPreparedPart,
    parts: readonly IAutoMovieMotionHumanPreparedPart[] = [],
  ): (time: number) => IAutoMovieMotionHumanPosture {
    const motion: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanAuthoring.prepare(context, { phases, base, parts });
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return (time: number): IAutoMovieMotionHumanPosture =>
      read(time, [], ["root"], entry);
  }
  const arc: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanFlight.arc(
    context,
    { phases, start: "airborne", end: "contact", velocity },
  );
  const fly: (time: number) => IAutoMovieMotionHumanPosture = prepared(arc);
  const root = (time: number): IAutoMovieVector3 => fly(time).root;
  const peak: number = start + velocity.y / g;
  const h: number = 0.1;
  const step: number = 0.001;
  const beforeEnd: number = contact - step;
  const peakHeight: number = entry.root.y + velocity.y ** 2 / (2 * g);
  const launch: IAutoMovieVector3 = root(start);
  const early: IAutoMovieVector3 = root(peak);
  const late: IAutoMovieVector3 = root(beforeEnd);
  TestValidator.predicate(
    "the root leaves its place and rides the parabola, level at vy / g",
    vclose(launch, entry.root, 0) &&
      vclose(late, projectile(entry.root, velocity, beforeEnd - start), 1e-12) &&
      nclose(early.y, peakHeight, 1e-12) &&
      nclose(root(peak - h).y, peakHeight - (g * h * h) / 2, 1e-12) &&
      nclose(root(peak + h).y, peakHeight - (g * h * h) / 2, 1e-12),
  );
  // A centered difference gives the exact midpoint rate of a quadratic.
  const launchRate: number = (root(start + 2 * step).y - launch.y) / (2 * step);
  const arrivalRate: number =
    (late.y - root(contact - 3 * step).y) / (2 * step);
  TestValidator.predicate(
    "gravity sets the vertical rate at take-off and just before landing",
    nclose(launchRate, velocity.y - g * step, 1e-10) &&
      nclose(arrivalRate, velocity.y - g * (contact - start - 2 * step), 1e-10),
  );
  const coast: (time: number) => IAutoMovieMotionHumanPosture = prepared(
    AutoMovieMotionHumanFlight.arc(context, {
      phases,
      start: "airborne",
      end: "contact",
      velocity,
      gravity: 0,
    }),
  );
  TestValidator.predicate(
    "zero gravity coasts on a straight line",
    vclose(
      coast(beforeEnd).root,
      AutoMovieEngineVector3.add(
        entry.root,
        AutoMovieEngineVector3.scale(velocity, beforeEnd - start),
      ),
      1e-12,
    ),
  );

  // 5: the flight record, the landing and the arc's refusals.
  TestValidator.equals(
    "the arc records zero momentum-carrying flights",
    arc.flights,
    0,
  );
  const landed: IAutoMovieVector3 = projectile(
    entry.root,
    velocity,
    contact - start,
  );
  const landing: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanFlight.arc(context, {
      phases,
      start: "airborne",
      end: "contact",
      velocity,
      land: world(landed),
    });
  TestValidator.predicate(
    "a met landing emits land at the arc's end; none without one",
    arc.events.length === 0 &&
      landing.events.length === 1 &&
      landing.events[0]!.name === "land" &&
      nclose(landing.events[0]!.time, contact, 1e-12),
  );
  TestValidator.equals(
    "the arc refuses a missed landing, an end before take-off and negative gravity",
    [
      refusal(() =>
        AutoMovieMotionHumanFlight.arc(context, {
          phases,
          start: "airborne",
          end: "contact",
          velocity,
          land: world({ ...landed, y: landed.y + 0.05 }),
        }),
      ),
      refusal(() =>
        AutoMovieMotionHumanFlight.arc(context, {
          phases,
          start: "contact",
          end: "airborne",
          velocity,
        }),
      ),
      refusal(() =>
        AutoMovieMotionHumanFlight.arc(context, {
          phases,
          start: "airborne",
          end: "contact",
          velocity,
          gravity: -1,
        }),
      ),
    ],
    [
      ["reach", "land"],
      ["parameter", "to"],
      ["parameter", "gravity"],
    ],
  );

  // 5b: without a velocity, the arc flies from the posture before it at
  // take-off to where that posture holds the root at its end (a hang base's
  // stance on the rim), the projectile through both.
  const caught: IAutoMovieVector3 = AutoMovieEngineVector3.add(entry.root, {
    x: 0.3,
    y: 1.1,
    z: 0.6,
  });
  const span: number = contact - start;
  const carried: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanFlight.arc(context, {
      phases,
      start: "airborne",
      end: "release",
      gravity: 0,
      velocity: AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(caught, entry.root),
        1 / span,
      ),
    });
  const meeting: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanFlight.arc(
      AutoMovieMotionHumanAuthoring.over(context, [carried]),
      { phases, start: "airborne", end: "contact" },
    );
  const between: (time: number) => IAutoMovieMotionHumanPosture = prepared(
    carried,
    [meeting],
  );
  const solved: IAutoMovieVector3 = {
    x: (caught.x - entry.root.x) / span,
    y: (caught.y - entry.root.y + (g * span * span) / 2) / span,
    z: (caught.z - entry.root.z) / span,
  };
  TestValidator.predicate(
    "an arc without a velocity meets the posture before it at its end",
    vclose(between(contact).root, caught, 1e-12) &&
      vclose(
        between(beforeEnd).root,
        projectile(entry.root, solved, beforeEnd - start),
        1e-12,
      ) &&
      vclose(
        between(start + span / 3).root,
        projectile(entry.root, solved, span / 3),
        1e-12,
      ),
  );

  // 6: the turn rests again before the first quarter point of the arc.
  const yaw: number = 8;
  const facing: (angle: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const forward: IAutoMovieQuaternion = facing(0);
  const turned: IAutoMovieQuaternion = facing(yaw);
  const narrow: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanPose.root(
    context,
    {
      phases,
      frame: "world",
      keys: [
        { time: "turn", root: { position: entry.root, rotation: forward } },
        { time: "crest", root: { position: entry.root, rotation: turned } },
        { time: "square", root: { position: entry.root, rotation: forward } },
      ],
    },
  );
  const inherited: (time: number) => IAutoMovieMotionHumanPosture = prepared(
    AutoMovieMotionHumanFlight.arc(
      AutoMovieMotionHumanAuthoring.over(context, [narrow]),
      { phases, start: "airborne", end: "contact", velocity },
    ),
  );
  const angleTolerance: number = AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE;
  TestValidator.predicate(
    "a short turn between the arc's initial probes keeps its keyed yaw",
    nclose(inherited(phases.time("crest")).yaw, yaw, angleTolerance) &&
      nclose(inherited(start + span / 4).yaw, 0, angleTolerance),
  );
  const touchdown: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanPose.root(context, {
      phases,
      frame: "world",
      keys: [
        { time: "contact", root: { position: entry.root, rotation: turned } },
        { time: "end", root: { position: entry.root, rotation: turned } },
      ],
    });
  const jumped: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [touchdown]);
  const ending: (time: number) => IAutoMovieMotionHumanPosture = prepared(
    touchdown,
    [
      AutoMovieMotionHumanFlight.arc(jumped, {
        phases,
        start: "airborne",
        end: "contact",
        velocity,
      }),
    ],
  );
  TestValidator.predicate(
    "the arc hands the attitude over to the landing at its declared second",
    nclose(ending(beforeEnd).yaw, 0, angleTolerance) &&
      nclose(ending(contact).yaw, yaw, angleTolerance),
  );
  const arrival: number = phases.time("arrival");
  const lastStep: (time: number) => IAutoMovieMotionHumanPosture = prepared(
    touchdown,
    [
      AutoMovieMotionHumanFlight.arc(jumped, {
        phases,
        start: "arrival",
        end: "contact",
        velocity,
      }),
    ],
  );
  TestValidator.predicate(
    "probes rounded to the end of a one-step arc check the incoming yaw",
    nclose(contact - arrival, Number.EPSILON / 2, 0) &&
      nclose(lastStep(arrival).yaw, 0, angleTolerance) &&
      nclose(lastStep(contact).yaw, yaw, angleTolerance),
  );
  TestValidator.equals(
    "an attitude jump inside the arc cannot meet the angular bound",
    refusal(() =>
      AutoMovieMotionHumanFlight.arc(jumped, {
        phases,
        start: "airborne",
        end: "release",
        velocity,
      }),
    ),
    ["parameter", "to"],
  );

  // 7: replay the same two seconds in the reverse order.
  TestValidator.predicate(
    "reads agree exactly whatever the sample order",
    vclose(root(beforeEnd), late, 0) && vclose(root(peak), early, 0),
  );
}
