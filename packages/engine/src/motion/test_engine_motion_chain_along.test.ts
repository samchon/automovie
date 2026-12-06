import {
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionPath,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin link offsets and frames on prepared paths.
 *
 * Scenarios:
 *
 * 1. A right angle gives a sqrt(2) m chord over a 2 m arc.
 * 2. Spatial twist rolls the link at 0.75 m without changing its forward axis.
 * 3. A closed square wraps across the seam and across laps.
 * 4. Empty links, invalid lengths or gaps and insufficient arc length refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the bend, spatial roll, wrap, and invalid geometry cases.
 * @evidence contracts/development/testing.md#behavioral-verification Prepare paths and lay the chain through the public engine entry point.
 * @evidence contracts/development/testing.md#independent-expectations Derive stations from straight segment lengths, chord direction from the right triangle, and roll from a quarter turn.
 */
export function test_engine_motion_chain_along(): void {
  const points: readonly IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 2 },
    { x: 2, y: 0, z: 2 },
    { x: 2, y: 0, z: 0 },
  ];
  const open = AutoMovieEngineMotionPath.prepare({
    points: points.slice(0, 3),
    join: "straight",
  });
  const closed = AutoMovieEngineMotionPath.prepare({
    points,
    join: "straight",
    closed: true,
  });
  if (!open.success || !closed.success) throw new Error("The two paths admit.");
  const links = [
    { link: "first", length: 2, gap: 0.25 },
    { link: "second", length: 0.25 },
  ];
  const along = AutoMovieEngineMotionChain.alongCurve;
  const args = {
    links,
    path: open.value,
    head: (t: number): number => 3 + t,
    twist: (distance: number): number => 120 * distance,
  };
  const route = along(args);
  if (!route.success) throw new Error(route.fix);
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const read = (): boolean => {
    const [first, second] = route.value.at(0);
    return (
      nclose(route.value.length, 2.5, 1e-12) &&
      vclose(first!.position, { x: 1, y: 0, z: 2 }, 1e-12) &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(first!.rotation, forward),
        { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 },
        1e-12,
      ) &&
      vclose(second!.position, { x: 0, y: 0, z: 0.75 }, 1e-12) &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(second!.rotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
        { x: -1, y: 0, z: 0 },
        1e-12,
      )
    );
  };
  TestValidator.predicate(
    "arc positions, chord heading and spatial roll",
    read,
  );
  route.value.at(0.75);
  TestValidator.predicate("same route after reading another second", read);
  TestValidator.error("head outside the open path's occupied range", () =>
    route.value.at(-0.75),
  );

  const circuit = along({
    ...args,
    path: closed.value,
    head: (t: number): number => t,
  });
  if (!circuit.success) throw new Error(circuit.fix);
  for (const t of [-7.5, 0.5, 8.5])
    TestValidator.predicate(
      "square wraps trailing links across the seam",
      () => {
        const [first, second] = circuit.value.at(t);
        return (
          vclose(first!.position, { x: 0, y: 0, z: 0.5 }, 1e-12) &&
          vclose(second!.position, { x: 1.75, y: 0, z: 0 }, 1e-12)
        );
      },
    );

  const empty = along({ ...args, links: [] });
  const zero = along({ ...args, links: [{ link: "a", length: 0 }] });
  const gap = along({ ...args, links: [{ ...links[0]!, gap: -1 }, links[1]!] });
  const tooLong = [{ link: "a", length: 9 }];
  const openShort = along({ ...args, links: tooLong });
  const closedShort = along({ ...args, path: closed.value, links: tooLong });
  TestValidator.predicate(
    "typed preparation failures identify the required input",
    () =>
      !empty.success &&
      empty.type === "links" &&
      empty.feasible?.minimum === 1 &&
      !zero.success &&
      zero.type === "length" &&
      zero.axis === "links[0].length" &&
      zero.value === 0 &&
      !gap.success &&
      gap.type === "length" &&
      gap.axis === "links[0].gap" &&
      gap.value === -1 &&
      !openShort.success &&
      openShort.type === "length" &&
      openShort.axis === "path" &&
      !closedShort.success &&
      closedShort.type === "closed" &&
      closedShort.axis === "path" &&
      nclose(closedShort.value, 8, 1e-12) &&
      closedShort.feasible?.minimum === 9,
  );
}
