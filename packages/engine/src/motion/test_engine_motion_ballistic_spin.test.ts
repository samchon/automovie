import { AutoMovieEngineMotionBallistic as Ballistic } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * An authored sports ball retains the gravity-only arc at zero spin and
 * samples still-air Magnus flight and plane impulses in any order.
 *
 * Scenarios:
 * 1. A smooth court drop has the same analytic rebound with and without
 *    a zero spin record.
 * 2. Topspin and backspin give mirrored circles in a gravity-free flight,
 *    and sidespin curls the same launch horizontally.
 * 3. With a half-life, the ball turns through the integrated angular speed.
 * 4. A curved leg hits the nearer plane and rejoins at its outgoing rate.
 * 5. A rough court caps the impulse at the Coulomb limit or at zero slip,
 *    and can add spin and lift to an initially nonspinning ball.
 * 6. Invalid spin inputs, coupled drag and lift and an unsupported attitude
 *    throw during preparation.
 */
export function test_engine_motion_ballistic_spin(): void {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const floor: Ballistic.IImpactPlane = {
    point: zero,
    normal: { x: 0, y: 2, z: 0 },
    restitution: 0.5,
  };
  const ball: Ballistic.IFlight = {
    origin: { x: 0, y: 2, z: 0 },
    velocity: { x: 8, y: 0, z: 0 },
    gravity: zero,
    radius: 0.11,
    end: 1,
  };
  const spin: Ballistic.ISpin = {
    angular: { x: 0, y: 0, z: 36 },
    mass: 0.43,
    gyration: 0.4,
    magnus: 2,
  };

  const drop: Ballistic.IFlight = {
    ...ball,
    origin: { x: 0, y: 0.625, z: 0 },
    velocity: { x: 4, y: -2, z: 0 },
    radius: 0.125,
    impacts: [floor],
  };
  const falling: Ballistic.IFlight = {
    ...drop,
    gravity: { x: 0, y: -8, z: 0 },
    end: 0.45,
  };
  const firstTouch: number = (Math.sqrt(3) - 1) / 4;
  const peak: number = firstTouch + Math.sqrt(3) / 8;
  const smooth: Ballistic.IPrepared = Ballistic.prepare(falling);
  const stationarySpin: Ballistic.IPrepared = Ballistic.prepare({
    ...falling,
    spin: { ...spin, angular: zero },
  });
  TestValidator.predicate(
    "zero spin preserves the smooth court's translation and impact",
    stationarySpin.impacts.length === 1 &&
      smooth.impacts.length === 1 &&
      nclose(stationarySpin.impacts[0]!.time, firstTouch, 1e-12) &&
      nclose(smooth.impacts[0]!.time, firstTouch, 1e-12) &&
      nclose(stationarySpin.at(peak).position.y, 0.3125, 1e-12) &&
      [peak, 0, 0.45, firstTouch, 0.125].every((t: number): boolean => {
        const sample: Ballistic.IState = stationarySpin.at(t);
        const legacy: Ballistic.IState = smooth.at(t);
        return vclose(sample.position, legacy.position, 1e-12) &&
          vclose(sample.velocity, legacy.velocity, 1e-12) &&
          vclose(sample.angular!, zero, 1e-12) && legacy.angular === undefined;
      }),
  );

  const omega: number = (2 * 1.225 * (4 * Math.PI / 3) * 0.11 ** 3 * 36) / 0.43;
  const backspin: Ballistic.IPrepared = Ballistic.prepare({
    ...ball,
    spin,
    start: 2,
    end: 3,
  });
  const topspin: Ballistic.IPrepared = Ballistic.prepare({
    ...ball,
    spin: { ...spin, angular: { x: 0, y: 0, z: -36 } },
    start: 2,
    end: 3,
  });
  const sidespin: Ballistic.IPrepared = Ballistic.prepare({
    ...ball,
    spin: { ...spin, angular: { x: 0, y: 36, z: 0 } },
    start: 2,
    end: 3,
  });
  TestValidator.predicate(
    "the MuJoCo sphere law turns opposite spins into mirrored circular arcs",
    [3, 2.125, 2.73, 2, 2.43, 2.125, 3.5, 1].every((t: number): boolean => {
      const phase: number = omega * Math.min(1, Math.max(t - 2, 0));
      const x: number = 8 * Math.sin(phase) / omega;
      const height: number = 8 * (1 - Math.cos(phase)) / omega;
      const vx: number = 8 * Math.cos(phase);
      const vy: number = 8 * Math.sin(phase);
      const up: Ballistic.IState = backspin.at(t);
      const down: Ballistic.IState = topspin.at(t);
      const side: Ballistic.IState = sidespin.at(t);
      return vclose(up.position, { x, y: 2 + height, z: 0 }, 2e-7) &&
        vclose(down.position, { x, y: 2 - height, z: 0 }, 2e-7) &&
        vclose(side.position, { x, y: 2, z: -height }, 2e-7) &&
        vclose(up.velocity, { x: vx, y: vy, z: 0 }, 2e-6) &&
        vclose(down.velocity, { x: vx, y: -vy, z: 0 }, 2e-6) &&
        vclose(up.angular!, spin.angular, 1e-12);
    }),
  );

  const halflife: number = 0.25;
  const fading: Ballistic.IPrepared = Ballistic.prepare({
    ...ball,
    spin: { ...spin, halflife, density: 0.6125 },
  });
  TestValidator.predicate(
    "half-density and spin decay give the integrated velocity heading",
    [0.9, 0.25, 0, 0.487, 0.75].every((t: number): boolean => {
      const share: number = 2 ** (-t / halflife);
      const phase: number = (omega / 2) * (halflife / Math.LN2) * (1 - share);
      const sample: Ballistic.IState = fading.at(t);
      return (
        vclose(
          sample.velocity,
          { x: 8 * Math.cos(phase), y: 8 * Math.sin(phase), z: 0 },
          2e-6,
        ) && nclose(sample.angular!.z, 36 * share, 1e-12)
      );
    }),
  );

  const touch: number = 0.203;
  const angle: number = omega * touch;
  const height: number = 2 - 8 * (1 - Math.cos(angle)) / omega;
  const curved: Ballistic.IPrepared = Ballistic.prepare({
    ...ball,
    end: 0.4,
    spin: { ...spin, angular: { x: 0, y: 0, z: -36 } },
    impacts: [
      floor,
      { ...floor, point: { x: 0, y: height - ball.radius, z: 0 } },
    ],
  });
  const impact: Ballistic.IImpact | undefined = curved.impacts[0];
  if (impact === undefined) throw new Error("The curved ball missed the plane.");
  const outgoing: Ballistic.IState = curved.at(impact.time);
  TestValidator.predicate(
    "a curved approach chooses the earlier plane and reads the outgoing key",
    curved.impacts.length === 1 && impact.plane === 1 &&
      nclose(impact.time, touch, 5e-8) &&
      nclose(outgoing.position.y, height, 2e-7) &&
      vclose(outgoing.velocity, { x: 8 * Math.cos(angle), y: 4 * Math.sin(angle), z: 0 }, 2e-6) &&
      nclose(outgoing.angular!.z, -36, 1e-12) &&
      curved.at(impact.time - 1e-4).velocity.y < 0 &&
      curved.at(impact.time + 1e-4).position.y > outgoing.position.y,
  );

  const noLift: Ballistic.ISpin = {
    ...spin,
    magnus: 0,
    angular: { x: 0, y: 0, z: -8 },
  };
  const sliding: Ballistic.IPrepared = Ballistic.prepare({
    ...drop,
    spin: noLift,
    impacts: [{ ...floor, friction: 0.1 }],
  });
  const gripping: Ballistic.IPrepared = Ballistic.prepare({
    ...drop,
    spin: noLift,
    impacts: [{ ...floor, friction: 1 }],
  });
  const generated: Ballistic.IPrepared = Ballistic.prepare({
    ...drop,
    spin: { ...spin, angular: zero },
    impacts: [{ ...floor, friction: 0.1 }],
  });
  const slide: Ballistic.IState = sliding.at(0.25);
  const grip: Ballistic.IState = gripping.at(0.25);
  const gain: Ballistic.IState = generated.at(0.25);
  const gainedPhase: number = omega * (0.125 / 0.11) ** 3 * (6 / 36) * 0.25;
  TestValidator.predicate(
    "the court impulse obeys its friction limit and stops before reversing slip",
    vclose(slide.velocity, { x: 3.7, y: 1, z: 0 }, 1e-12) &&
      nclose(slide.angular!.z, -14, 1e-12) &&
      nclose(grip.velocity.x, 4 - 6 / 7, 1e-12) &&
      nclose(grip.velocity.x + 0.125 * grip.angular!.z, 0, 1e-12) &&
      nclose(gain.angular!.z, -6, 1e-12) &&
      nclose(
        generated.at(0.5).velocity.y,
        Math.cos(gainedPhase) - 3.7 * Math.sin(gainedPhase),
        2e-6,
      ) &&
      nclose(sliding.at(0.5).position.x, 1 + 3.7 * 0.25, 1e-12),
  );

  TestValidator.predicate(
    "bad half-life, mass, and unsupported flight modes fail at preparation",
    rejects({ ...ball, spin: { ...spin, halflife: 0 } }, "half-life") &&
      rejects({ ...ball, spin: { ...spin, mass: 0 } }, "mass") &&
      rejects({ ...drop, spin, impacts: [{ ...floor, friction: -1 }] }, "friction") &&
      rejects(
        { ...ball, spin, drag: { coefficient: 1, area: 0.02, mass: 0.43 } },
        "requires Magnus lift disabled",
      ) &&
      rejects(
        { ...ball, spin, attitude: { kind: "velocity" } },
        "requires fixed visual attitude",
      ),
  );
}

/** Observe the public preparation failure without reaching into its helpers. */
function rejects(flight: Ballistic.IFlight, message: string): boolean {
  try {
    Ballistic.prepare(flight);
    return false;
  } catch (error) {
    return error instanceof Error && error.message.includes(message);
  }
}
