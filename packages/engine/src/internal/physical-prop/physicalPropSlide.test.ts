import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import { assert, describe, it } from "../../../../../test/src/support/unit";
import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineGravity } from "../../physics/AutoMovieEngineGravity";
import type { AutoMovieEnginePhysicalProp } from "../../physics/AutoMovieEnginePhysicalProp";
import { preparePhysicalPropSlide } from "./preparePhysicalPropSlide";

describe("preparePhysicalPropSlide", () => {
  /**
   * A prop sliding on a plane keeps Coulomb's closed forms.
   *
   * Scenarios:
   *
   * 1. From rest on a 30° slope with friction 0.2 it accelerates at
   *    g (sin 30° − 0.2 cos 30°) = 3.204763 m/s² and has slid 6.409527 m down it
   *    after 2 s, never resting.
   * 2. Thrown at 3 m/s on level ground with friction 0.5 it slows at 0.5 g, is at
   *    0.679350 m after 0.3 s and rests at 0.611830 s, 0.917745 m on, held there.
   * 3. Thrown 2 m/s straight up a 30° slope with friction 0.7 it slows at
   *    g (sin 30° + 0.7 cos 30°) and rests after 0.184361 s, 0.184361 m up.
   * 4. Negative friction, a downward normal and excessive normal speed refuse.
   * 5. An uphill reversal reports the solved zero-rate second with or without
   *    friction. A window ending before the zero leaves the event absent.
   * 6. A transverse launch exposes its original moving cubic intervals and
   *    stops at its Coulomb event within the 1 mm film refinement.
   *
   */
  it("covers slope, friction, direction, interval and clock boundaries", (): void => {
    const g: number = AutoMovieEngineGravity.STANDARD;
    const sin: number = 0.5;
    const cos: number = Math.sqrt(3) / 2;
    const slope: IAutoMovieVector3 = { x: sin, y: cos, z: 0 };
    // Down the slope runs along (cos 30°, −sin 30°, 0).
    const down: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
      slide(slope, 0.2, { x: 0, y: 0, z: 0 }, 2),
    );
    assert.deepEqual(down.interval, undefined, "straight slide has no integrated intervals");
    const accel: number = g * (sin - 0.2 * cos);
    assert.deepEqual(down.rest, Infinity, "never rests");
    near("down after 2 s", down.at(2).transform.position, {
      x: 0.5 * accel * 4 * cos,
      y: -0.5 * accel * 4 * sin,
      z: 0,
    });
    near("down acceleration", down.at(1).acceleration, {
      x: accel * cos,
      y: -accel * sin,
      z: 0,
    });

    const level: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
      slide({ x: 0, y: 1, z: 0 }, 0.5, { x: 3, y: 0, z: 0 }, 2),
    );
    assert(nclose(level.rest, 3 / (0.5 * g), 1e-9), `level rest ${level.rest}`);
    near("level at 0.3 s", level.at(0.3).transform.position, {
      x: 3 * 0.3 - 0.25 * g * 0.09,
      y: 0,
      z: 0,
    });
    const after: IAutoMovieMotionFrameSample = level.at(1.5);
    near("level held", after.transform.position, {
      x: 9 / g,
      y: 0,
      z: 0,
    });
    near("level held still", after.velocity, { x: 0, y: 0, z: 0 });

    const brake: number = g * (sin + 0.7 * cos);
    const up: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
      slide(slope, 0.7, { x: -2 * cos, y: 2 * sin, z: 0 }, 1),
    );
    assert(nclose(up.rest, 2 / brake, 1e-9), `uphill rest ${up.rest}`);
    near("uphill stop", up.at(1).transform.position, {
      x: (-2 / brake) * cos,
      y: (2 / brake) * sin,
      z: 0,
    });

    refused(
      slide({ x: 0, y: 1, z: 0 }, -0.1, { x: 1, y: 0, z: 0 }, 1),
      "surface",
      "surface.friction",
    );
    refused(
      slide({ x: 0, y: -1, z: 0 }, 0.5, { x: 1, y: 0, z: 0 }, 1),
      "surface",
      "surface.normal",
    );
    refused(
      slide({ x: 0, y: 1, z: 0 }, 0.5, { x: 1, y: 1, z: 0 }, 1),
      "leaving",
      "velocity",
    );
    checkBoundaries();
    checkTransverse();
  });

  /**
   * The slide clock holds the incoming and outgoing endpoints.
   *
   * Scenarios:
   *
   * 1. At film second 4, 1.5 m/s under 3 m/s² braking travels 0.375 m
   *    in 0.5 s, even when the requested read window is shorter.
   * 2. A weakly braked uphill throw turns and accelerates downhill.
   * 3. On a 45-degree grade at unit friction, a stationary prop holds and
   *    a moving downhill prop keeps its speed until the supplied end.
   */
  function checkBoundaries(): void {
    const g: number = AutoMovieEngineGravity.STANDARD;
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const level = admitted(
      slide({ x: 0, y: 1, z: 0 }, 3 / g, { x: 0, y: 0, z: 1.5 }, 4.1, 4),
    );
    assert(nclose(level.rest, 4.5, 1e-12) &&
        level.end === level.rest &&
        level.instants.length === 1 &&
        level.instants[0]?.label === "rest" &&
        level.instants[0].time === level.rest, "one rest at film second 4.5");
    near("after rest", level.at(5).transform.position, { ...zero, z: 0.375 });
    near("at release", level.at(4).velocity, zero);
    near("before release", level.at(3).transform.position, zero);
    near("before rest", level.at(4.49).velocity, { ...zero, z: 0.03 });
    near("at rest", level.at(4.5).velocity, zero);

    const slope: IAutoMovieVector3 = { x: 1, y: 1, z: 0 };
    const uphill: IAutoMovieVector3 = { x: -1, y: 1, z: 0 };
    const returning = admitted(slide(slope, 0.5, uphill, 2));
    // Each world component decelerates at 3g/4 on ascent, then the
    // downhill components accelerate at g/4 from the turning point.
    const turn: number = 4 / (3 * g);
    assert.deepEqual(returning.rest, Infinity, "turn is transient");
    assert(returning.turn !== undefined && nclose(returning.turn, turn, 1e-12), "the uphill zero-rate second is returned");
    const truncated = admitted(slide(slope, 0.5, uphill, turn / 2));
    assert.deepEqual(truncated.turn, undefined, "no turn before reversal");
    const unbraked = admitted(slide(slope, 0, uphill, 2, 1));
    const unbrakedTurn: number = 1 + 2 / g;
    assert(unbraked.turn !== undefined && nclose(unbraked.turn, unbrakedTurn, 1e-12), "the zero-friction turning second uses the film clock");
    near(
      "the frictionless turning rate",
      unbraked.at(unbrakedTurn).velocity,
      zero,
    );
    near("at the turn", returning.at(turn).velocity, zero);
    const displacement: number = -turn / 2 + g / 32;
    near(
      "half a second after turning",
      returning.at(turn + 0.5).transform.position,
      {
        x: displacement,
        y: -displacement,
        z: 0,
      },
    );
    near("return velocity", returning.at(turn + 0.5).velocity, {
      x: g / 8,
      y: -g / 8,
      z: 0,
    });

    const held = admitted(slide(slope, 1, zero, 2, 1));
    assert.deepEqual(held.rest, 1, "static friction holds at release");
    near("static hold", held.at(2).transform.position, zero);
    const coasting = admitted(slide(slope, 1, { x: 1, y: -1, z: 0 }, 2, 1));
    assert.deepEqual(coasting.rest, Infinity, "critical downhill motion persists");
    assert.deepEqual(coasting.end, 2, "read horizon");
    assert.deepEqual(coasting.instants.length, 0, "no rest instant");
    near("coasting inside", coasting.at(1.9).velocity, { x: 1, y: -1, z: 0 });
    near("at the horizon", coasting.at(2).velocity, zero);
    near("beyond the horizon", coasting.at(3).transform.position, {
      x: 1,
      y: -1,
      z: 0,
    });
    const slowing = admitted(slide(slope, 2, { x: 1, y: -1, z: 0 }, 2));
    assert(nclose(slowing.rest, 2 / g, 1e-12), "downhill braking time");
    near("downhill braking distance", slowing.at(2).transform.position, {
      x: 1 / g,
      y: -1 / g,
      z: 0,
    });
  }

  /**
   * An across-slope launch turns downhill and reaches rest at its solved event.
   *
   * Scenarios:
   *
   * 1. Launch at 2 m/s across a 45-degree grade with friction 2.
   *    The downhill and transverse terminal displacements follow by
   *    integrating the velocity components to rest.
   */
  function checkTransverse(): void {
    const across = admitted(
      slide({ x: 1, y: 1, z: 0 }, 2, { x: 0, y: 0, z: 2 }, 8, 3),
    );
    const a: number = AutoMovieEngineGravity.STANDARD / Math.SQRT2;
    // Friction acceleration is 2a. The quantity 2|v| + v_down starts
    // at 4 m/s, decreases at 3a, and vanishes only at rest.
    assert(nclose(across.rest, 3 + 4 / (3 * a), 1e-12) &&
        across.end === across.rest &&
        across.instants[0]?.time === across.rest, "transverse stop time");
    // With dτ = dt/|v|, |v| ± v_down = 2 exp(-(2 ∓ 1)aτ) and
    // v_cross = 2 exp(-2aτ). Integrating v |v| dτ from 0 to infinity
    // gives 1/(3a) downhill and 16/(15a) across. Allow the film's 1 mm
    // position refinement for the integrated terminal position.
    const end: IAutoMovieVector3 = across.at(across.rest).transform.position;
    const downhill: number = 1 / (3 * a * Math.SQRT2);
    assert(Math.hypot(end.x - downhill, end.y + downhill, end.z - 16 / (15 * a)) <=
        AutoMovieEngineFilmTolerance.REFINEMENT, "solved stop position");
    near("held beyond event", across.at(8).transform.position, end);
    near("event is at rest", across.at(across.rest).velocity, {
      x: 0,
      y: 0,
      z: 0,
    });
    const read: AutoMovieEnginePhysicalProp.ISlidePlan["interval"] = across.interval;
    if (read === undefined) throw new Error("Transverse slide must expose its retained intervals");
    const first: IAutoMovieMotionTrajectoryInterval = read(0);
    const next: IAutoMovieMotionTrajectoryInterval = read(first.end);
    assert.deepEqual(first.start, 0, "interval clock starts at release");
    assert.deepEqual(next.start, first.end, "adjacent interval owns its opening");
    assert.deepEqual(first.first[2], 2, "moving tangent at release");
    assert.deepEqual(across.at(across.start).velocity.z, 0, "held rate at release");
    assert(first.startState !== read(0).startState, "interval calls own their arrays");
    const span: number = first.end - first.start;
    const midpoint: number[] = [0, 1, 2].map((axis): number =>
      (first.startState[axis]! + first.endState[axis]!) / 2 +
        (first.first[axis]! - first.last[axis]!) * span / 8,
    );
    const shown: IAutoMovieVector3 = across.at(
      across.start + span / 2,
    ).transform.position;
    assert(Math.hypot(shown.x - midpoint[0]!, shown.y - midpoint[1]!, shown.z - midpoint[2]!) < 1e-12, "original Hermite midpoint");
  }

  /**
   * A prop slide requires a forward read window.
   *
   * Scenarios:
   *
   * 1. A reversed or zero-length window refuses even when the prop is holding
   *    on a level plane and would otherwise stop at the start.
   */
  it("refuses inverse, empty and unrepresentable slide windows", (): void => {
    for (const end of [0.99, 1])
      refused(
        slide({ x: 0, y: 1, z: 0 }, 0.5, { x: 0, y: 0, z: 0 }, end, 1),
        "interval",
        "end",
      );
  });

  /**
   * A transverse slide keeps its direction when the supplied normal is scaled.
   *
   * Scenarios:
   *
   * 1. A plane with equal normal components has grade √2. At twice that
   *    friction, a transverse launch rests at the angle-dependent second.
   * 2. An equal-component normal scaled to 1e308 describes the same plane.
   */
  it("keeps the same accepted slide under a scaled support normal", (): void => {
    const speed: number = Math.sqrt(38);
    const along: number = 15 / Math.sqrt(6);
    const pull: number = AutoMovieEngineGravity.STANDARD * Math.sqrt(2 / 3);
    const expected: number = (2 * speed + along) / (3 * pull);
    for (const scale of [1, 1e308]) {
      const plan: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
        slide(
          { x: scale, y: scale, z: scale },
          2 * Math.SQRT2,
          { x: 2, y: -5, z: 3 },
          2,
        ),
      );
      assert(nclose(plan.rest, expected, 1e-12), `rest second with normal scale ${scale}: ${plan.rest}`);
    }
  });

  /**
   * A transverse slide may stop in the first representable film second.
   *
   * Scenarios:
   *
   * 1. A tiny across-slope launch at film second 1 has a positive physical
   *    stop duration below half a floating-point step of the film clock.
   *    The stop appears at 1 and subsequent samples hold within 1 nm of release.
   */
  it("holds the exact representable terminal point at rounded rest", (): void => {
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const plan: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
      slide({ x: 1, y: 1, z: 0 }, 2, { ...zero, z: 1e-17 }, 2, 1),
    );
    assert.deepEqual(plan.rest, 1, "rounded stop");
    assert.deepEqual(plan.end, 1, "rounded end");
    assert.deepEqual(plan.instants, [
      { time: 1, label: "rest" },
    ], "rounded rest instant");
    const held: IAutoMovieMotionFrameSample = plan.at(1.5);
    near("rounded rest position", held.transform.position, zero);
    near("rounded rest velocity", held.velocity, zero);
  });
});

/** Run a slide with the release frame at the world origin. */
function slide(
  normal: IAutoMovieVector3,
  friction: number,
  velocity: IAutoMovieVector3,
  end: number,
  start: number = 0,
): ReturnType<typeof preparePhysicalPropSlide> {
  return preparePhysicalPropSlide({
    from: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    velocity,
    surface: {
      point: { x: 0, y: 0, z: 0 },
      normal,
      friction,
      resistance: 0,
    },
    start,
    end,
  });
}

/** Read the prepared plan or report the unexpected refusal. */
function admitted(
  result: ReturnType<typeof preparePhysicalPropSlide>,
): AutoMovieEnginePhysicalProp.ISlidePlan {
  if (result.success === false)
    throw new Error(`refused ${result.type} at ${result.axis}`);
  return result.value;
}

/** Check the expected refusal kind and failed input axis. */
function refused(
  result: ReturnType<typeof preparePhysicalPropSlide>,
  type: AutoMovieEnginePhysicalProp.RefusalKind,
  axis: string,
): void {
  assert(result.success === false && result.type === type && result.axis === axis, `refused ${type} at ${axis}: ${JSON.stringify(result)}`);
}

/** Compare a position or rate componentwise to 1e-9 in its unit. */
function near(
  label: string,
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
): void {
  assert(nclose(actual.x, expected.x, 1e-9) &&
      nclose(actual.y, expected.y, 1e-9) &&
      nclose(actual.z, expected.z, 1e-9), `${label}: ${JSON.stringify(actual)}`);
}
