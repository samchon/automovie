import {
  AutoMovieEngineNavigationMesh,
  AutoMovieEngineSpace,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanLocomotion,
  AutoMovieMotionHumanNavigation,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Prepare each public locomotion variant and read its authored timing.
 *
 * Scenarios:
 *
 * 1. A walker and a runner depart after a wait and settle by the deadline.
 *    A backward run has a flight interval and uses the same fixed clock.
 * 2. A stepped turn emits an arrival. An unchanged heading has no footfall.
 * 3. Each direction of a shuffle moves the foot on that side first.
 * 4. A crouch-walk travels lower than its waiting stance, settles by its
 *    deadline and refuses a zero pelvis drop.
 * 5. A bent route holds its intermediate stance until the requested restart.
 * 6. The navigation walk leaves the blocked chord to pass an obstacle.
 *    The route command refuses a walk with coincident endpoints.
 */
export async function test_motions_locomotion_template_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const options: motionActionContext.IOptions = { offset: 3, tempo: 1.1 };
  for (const mode of ["walk", "run", "backpedal"] as const) {
    const motion: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanLocomotion.travel(
        motionActionContext<AutoMovieMotionHumanLocomotion.ITravel>(
          body,
          {
            mode,
            path: [{ x: 0, y: 0, z: mode === "backpedal" ? -4 : 4 }],
            ...(mode === "backpedal" ? { speed: 2.4 } : {}),
            wait: 0.4,
            seconds: 8,
            hold: 0.2,
          },
          options,
        ),
      );
    fixedWindow(mode, motion, 0.4, 8.4, 8.6);
    TestValidator.predicate(
      `${mode} schedules numbered footfalls in the travel window`,
      motion.events.some(
        ({ name, time }): boolean =>
          /HeelStrike\d+$/.test(name) && time > 0.4 && time <= 8.4,
      ) &&
        bears(motion, 8.5, "leftFoot") &&
        bears(motion, 8.5, "rightFoot"),
    );
    if (mode === "backpedal")
      TestValidator.predicate(
        "the fast backpedal schedules a flight",
        motion.contacts.some(({ end }): boolean => {
          const after: number = motion.end * end + 1e-6;
          return (
            after > 0.4 &&
            after < 8.4 &&
            !bears(motion, after, "leftFoot") &&
            !bears(motion, after, "rightFoot")
          );
        }),
      );
  }

  const turn: AutoMovieMotionHumanLocomotion.ITurnInPlace = {
    facing: { type: "yaw", yaw: 90 },
    wait: 0.4,
    seconds: 5,
    hold: 0.2,
  };
  const turned: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanLocomotion.turnInPlace(
      motionActionContext(body, turn, options),
    );
  fixedWindow("turn", turned, 0.4, 5.4, 5.6);
  TestValidator.predicate(
    "the stepped turn arrives during travel",
    second(turned, "arrive") > 0.4 && second(turned, "arrive") <= 5.4,
  );
  const still: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanLocomotion.turnInPlace(
      motionActionContext<AutoMovieMotionHumanLocomotion.ITurnInPlace>(
        body,
        { ...turn, facing: { type: "yaw", yaw: 0 } },
        options,
      ),
    );
  TestValidator.predicate(
    "the unchanged heading holds both feet and publishes no landing",
    !still.events.some(({ name }): boolean => /HeelStrike|arrive/.test(name)) &&
      bears(still, 3, "leftFoot") &&
      bears(still, 3, "rightFoot"),
  );
  refuses("short turn", "end", () =>
    AutoMovieMotionHumanLocomotion.turnInPlace(
      motionActionContext(body, { ...turn, seconds: 0.01 }, options),
    ),
  );

  for (const first of ["leftFoot", "rightFoot"] as const) {
    const follow: Foot = first === "leftFoot" ? "rightFoot" : "leftFoot";
    const shuffle: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanLocomotion.sideShuffle(
        motionActionContext(
          body,
          {
            travel: { x: first === "leftFoot" ? 0.15 : -0.15, y: 0, z: 0 },
            leadSeconds: 0.15,
            followSeconds: 0.2,
            hold: 0.1,
          },
          options,
        ),
      );
    TestValidator.predicate(
      `shuffle toward ${first} plants in the authored order`,
      nclose(second(shuffle, "follow"), 0.15, 1e-9) &&
        nclose(second(shuffle, "step1"), 0.35, 1e-9) &&
        nclose(shuffle.end, 0.45, 1e-9) &&
        shuffle.decisive === "step1" &&
        !bears(shuffle, 0.075, first) &&
        bears(shuffle, 0.075, follow) &&
        bears(shuffle, 0.25, first) &&
        !bears(shuffle, 0.25, follow) &&
        bears(shuffle, 0.4, first) &&
        bears(shuffle, 0.4, follow),
    );
  }

  const low: AutoMovieMotionHumanLocomotion.ICrouchWalk = {
    target: floor(0, 2),
    pelvis: -0.12,
    wait: 0.4,
    seconds: 6,
    hold: 0.2,
  };
  const approach: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.ICrouchWalk> =
    motionActionContext(body, low, options);
  const crouched: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanLocomotion.crouchWalk(approach);
  const arrival: number = second(crouched, "arrive");
  const readCrouch: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, crouched);
  const midTravel: number = (0.4 + arrival) / 2;
  fixedWindow("crouch-walk", crouched, 0.4, 6.4, 6.6);
  TestValidator.predicate(
    "the body travels lower than its waiting posture",
    readCrouch(midTravel, [], undefined, approach.entry.posture).root.y <
      readCrouch(0.2, [], undefined, approach.entry.posture).root.y - 0.01,
  );
  TestValidator.predicate(
    "the crouch-walk emits a final arrival and keeps both feet at rest",
    arrival > 0.4 &&
      arrival <= 6.4 &&
      bears(crouched, 6.5, "leftFoot") &&
      bears(crouched, 6.5, "rightFoot"),
  );
  refuses("no crouch displacement", "pelvis", () =>
    AutoMovieMotionHumanLocomotion.crouchWalk(
      motionActionContext(body, { ...low, pelvis: 0 }, options),
    ),
  );

  const route: AutoMovieMotionHumanLocomotion.IRouteWithStop = {
    stop: floor(0, 2),
    target: floor(2, 2),
    arrivalFacing: "path",
    firstSeconds: 8,
    secondSeconds: 5,
  };
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.IRouteWithStop> =
    motionActionContext(body, route, options);
  const stopped: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanLocomotion.routeWithStop(context);
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, stopped);
  const before: IAutoMovieVector3 = read(
    7,
    [],
    undefined,
    context.entry.posture,
  ).root;
  const resumed: IAutoMovieVector3 = read(
    8,
    [],
    undefined,
    context.entry.posture,
  ).root;
  TestValidator.predicate(
    "the body waits on both feet until the fixed restart cue",
    nclose(second(stopped, "resume"), 8, 1e-9) &&
      nclose(stopped.end, 13, 1e-9) &&
      bears(stopped, 7, "leftFoot") &&
      bears(stopped, 7, "rightFoot") &&
      nclose(before.x, resumed.x, 1e-6) &&
      nclose(before.z, resumed.z, 1e-6) &&
      second(stopped, "arrive") > 8 &&
      second(stopped, "arrive") <= 13,
  );
  navigateAroundObstacle(body);
}

/** Prepare a real detour and read how its waypoints affect the gait. */
function navigateAroundObstacle(body: IAutoMovieMotionHumanBody): void {
  const mesh: ReturnType<typeof AutoMovieEngineNavigationMesh.prepare> =
    AutoMovieEngineNavigationMesh.prepare({
      area: {
        outer: AutoMovieEngineSpace.footprintRing([
          { x: -4, y: 0, z: -2 },
          { x: 4, y: 0, z: -2 },
          { x: 4, y: 0, z: 8 },
          { x: -4, y: 0, z: 8 },
        ]),
        holes: [],
      },
      obstacles: [
        {
          footprint: [
            { x: -1, y: 0, z: 2 },
            { x: 1, y: 0, z: 2 },
            { x: 1, y: 0, z: 4 },
            { x: -1, y: 0, z: 4 },
          ],
        },
      ],
      radius: 0.5,
      height: 2,
    });
  if (!mesh.success) throw new Error(mesh.fix);
  const params: AutoMovieMotionHumanLocomotion.INavigate = {
    mesh: mesh.value,
    from: { x: 0, y: 0, z: 0 },
    to: { x: 0, y: 0, z: 6 },
    wait: 0.4,
    seconds: 10,
    hold: 0.2,
  };
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.INavigate> =
    motionActionContext(body, params, { at: params.from });
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanLocomotion.navigate(context);
  fixedWindow("navigation", motion, 0.4, 10.4, 10.6);
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const detours: boolean = motion.events.some(({ name, time }): boolean => {
    if (!/HeelStrike\d+$/.test(name)) return false;
    const root: IAutoMovieVector3 =
      read(time, [], undefined, context.entry.posture).root;
    return root.z > 2 && root.z < 4 && Math.abs(root.x) > 1;
  });
  TestValidator.predicate("travel passes beside the obstacle", detours);
  const failure: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanLocomotion.navigate({
        ...context,
        params: { ...params, to: { x: 0, y: 0, z: 3 } },
      }),
  );
  TestValidator.equals(
    "an endpoint inside the obstacle propagates the mesh refusal",
    [failure?.kind, failure?.axis],
    ["reach", "to"],
  );
  const coincident: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanNavigation.walkPath({
        mesh: mesh.value,
        from: params.from,
        to: params.from,
      }),
  );
  TestValidator.equals(
    "coincident mesh endpoints refuse a walking path",
    [coincident?.kind, coincident?.axis],
    ["parameter", "path"],
  );
}

type Foot = "leftFoot" | "rightFoot";

/** A named event in action seconds. */
function second(motion: IAutoMovieMotionHumanPrepared, name: string): number {
  return motion.events.find((event): boolean => event.name === name)!.time;
}

/** Read a foot's declared ground plant at an interior second. */
function bears(
  motion: IAutoMovieMotionHumanPrepared,
  time: number,
  foot: Foot,
): boolean {
  const share: number = time / motion.end;
  return motion.contacts.some(
    (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
      contact.part === foot &&
      (contact.kind === "plant" || contact.kind === "pivot") &&
      contact.support.kind === "ground" &&
      contact.start <= share && share < contact.end,
  );
}

/** A level floor target with +Z heading. */
function floor(x: number, z: number): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: {
      position: { x, y: 0, z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

/** The film offset and occurrence tempo leave these local seconds unchanged. */
function fixedWindow(
  name: string,
  motion: IAutoMovieMotionHumanPrepared,
  move: number,
  deadline: number,
  end: number,
): void {
  const stand: IAutoMovieMotionHumanInterruptRow | undefined =
    motion.interrupts.stand?.[0];
  TestValidator.predicate(
    `${name} keeps its clock and offers a stand at its settled end`,
    nclose(second(motion, "move"), move, 1e-9) &&
      nclose(second(motion, "hold"), deadline, 1e-9) &&
      nclose(motion.end, end, 1e-9) &&
      stand?.window.start === 1 &&
      stand.window.end === 1,
  );
}

/** Read a propagated typed refusal without matching its message. */
function refuses(label: string, axis: string, prepare: () => unknown): void {
  const failure: AutoMovieMotionHumanRefusal | null =
    captureRefusal(AutoMovieMotionHumanRefusal, prepare);
  TestValidator.equals(
    label,
    [failure?.kind, failure?.axis],
    ["parameter", axis],
  );
}
