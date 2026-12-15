import assert from "node:assert/strict";
import { nclose, qclose, vclose } from "@automovie/config";
import { describe, test } from "vitest";
import type { IAutoMovieMotionConveyor, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import { conveyorPrepare } from "./conveyorPrepare";

/**
 * An escalator loop in the YZ plane: a 1 m lower landing, a 3-4-5 incline, a
 * 1 m upper landing, a 3-4-5 descent and a 10 m return, 22 m around.
 */
const PATH: readonly IAutoMovieVector3[] = [
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 1 },
  { x: 0, y: 3, z: 5 },
  { x: 0, y: 3, z: 6 },
  { x: 0, y: 0, z: 10 },
];

describe("conveyorPrepare", () => {
  test("reads tangent-turned links in a batch bit for bit as their own frames, both ways round", () => {
    for (const speed of [0.7, -0.7]) {
      const band: IAutoMovieMotionConveyor.IPrepared = prepared(speed);
      assert.equal(band.length, 22);
      const stations: number[] = Array.from({ length: 64 }, (_, i: number) => (band.length * i) / 64);
      const read = band.prepareStations(stations);
      for (const t of [0, 1.3, 9.75, 31.4, -12])
        assert.deepEqual(read(t), stations.map((station: number) => band.frame(station)(t)));
    }
  });

  test("turns a link on the incline to its 3-4-5 grade", () => {
    // At station 3.5, halfway up the incline, the tangent is (0, 3, 4) / 5.
    const [link] = prepared(1).prepareStations([3.5])(0);
    assert.deepEqual(link!.translation, { x: 0, y: 1.5, z: 3 });
    const { x, y, z, w } = link!.rotation;
    // The link's +Z, turned by its quaternion, is the incline's unit tangent.
    const forward: IAutoMovieVector3 = {
      x: 2 * (x * z + w * y),
      y: 2 * (y * z - w * x),
      z: 1 - 2 * (x * x + y * y),
    };
    assert.ok(Math.abs(forward.x) <= 1e-12 && Math.abs(forward.y - 0.6) <= 1e-12 && Math.abs(forward.z - 0.8) <= 1e-12);
  });

  test("refuses a path of one vertex and a path with no length", () => {
    const orientation: IAutoMovieMotionConveyor.IOrientation = { type: "level" };
    const travel = (t: number): number => t;
    const single = conveyorPrepare({ path: [PATH[0]!], travel, orientation });
    const still = conveyorPrepare({ path: [PATH[0]!, { ...PATH[0]! }], travel, orientation });
    assert.deepEqual([single.success, still.success], [false, false]);
    if (single.success || still.success) assert.fail("both paths violate the authored loop contract");
    assert.deepEqual([single, still].map(({ errors }) => {
      const error = errors[0]!;
      return [error.domain, error.path, error.value, error.reason];
    }), [
      ["constraint", "$input.path", 1, "a closed path needs two vertices, not 1"],
      ["constraint", "$input.path", 2, "the closed path has no length"],
    ]);
  });
});

describe("conveyorPrepare on a rectangular loop", () => {
  /** A 22 m loop: 10 m along +Z, a 1 m riser, 10 m back and 1 m down. */
  const RECTANGLE: readonly IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 10 },
    { x: 0, y: 1, z: 10 },
    { x: 0, y: 1, z: 0 },
  ];

  function admitted(props: IAutoMovieMotionConveyor.IProps): IAutoMovieMotionConveyor.IPrepared {
    const result: IAutoMovieMotionConveyor.IResult = conveyorPrepare(props);
    if (!result.success) throw new Error(result.errors[0]!.reason);
    return result.value;
  }

  test("carries each station to (station + travel) mod length, both ways round", () => {
    let readsOfTravel: number = 0;
    const level: IAutoMovieMotionConveyor.IPrepared = admitted({
      path: RECTANGLE,
      travel: (t: number): number => {
        ++readsOfTravel;
        return 0.5 * t;
      },
      orientation: { type: "level" },
    });
    assert.ok(nclose(level.length, 22, 1e-12));
    for (const [name, station, t, expected] of [
      ["station 0 after 4 s", 0, 4, { x: 0, y: 0, z: 2 }],
      ["station 21 wraps to 1", 21, 4, { x: 0, y: 0, z: 1 }],
      ["station 9.5 climbs the riser", 9.5, 2, { x: 0, y: 0.5, z: 10 }],
      ["station 0 runs back", 0, -4, { x: 0, y: 1, z: 1 }],
    ] as const)
      assert.ok(vclose(level.frame(station)(t).translation, expected, 1e-12), name);
    assert.equal(readsOfTravel, 4, "one travel lookup per read");
    assert.ok(
      qclose(level.frame(10.5)(0).rotation, { x: 0, y: 0, z: 0, w: 1 }, 1e-15),
      "level links keep the identity on the riser",
    );
  });

  test("turns tangent links up the riser and lets the outgoing tangent own a repeated corner", () => {
    const tangent: IAutoMovieMotionConveyor.IPrepared = admitted({
      path: RECTANGLE,
      travel: (t: number): number => 0.5 * t,
      orientation: { type: "tangent", axis: { x: 1, y: 0, z: 0 } },
    });
    assert.ok(qclose(tangent.frame(3)(0).rotation, { x: 0, y: 0, z: 0, w: 1 }, 1e-12));
    const riser: IAutoMovieTransform = tangent.frame(10.5)(0);
    assert.ok(vclose(rotateVector(riser.rotation, { x: 0, y: 0, z: 1 }), { x: 0, y: 1, z: 0 }, 1e-12));
    assert.ok(vclose(rotateVector(riser.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: -1 }, 1e-12));

    const repeated: IAutoMovieMotionConveyor.IPrepared = admitted({
      path: [RECTANGLE[0]!, RECTANGLE[1]!, RECTANGLE[1]!, RECTANGLE[2]!, RECTANGLE[3]!],
      travel: (t: number): number => 0.5 * t,
      orientation: { type: "tangent", axis: { x: 1, y: 0, z: 0 } },
    });
    const turn: IAutoMovieTransform = repeated.frame(10)(0);
    assert.ok(vclose(turn.translation, { x: 0, y: 0, z: 10 }, 0));
    assert.ok(
      vclose(rotateVector(turn.rotation, { x: 0, y: 0, z: 1 }), { x: 0, y: 1, z: 0 }, 1e-12),
      "the exact corner station faces along the outgoing riser",
    );
    assert.ok(
      qclose(repeated.frame(10 - 2 ** -49)(0).rotation, { x: 0, y: 0, z: 0, w: 1 }, 1e-12),
      "the representable station before the corner stays on the approach",
    );
    // Links two metres apart keep that spacing across the riser.
    const first: (t: number) => IAutoMovieTransform = repeated.frame(8);
    const second: (t: number) => IAutoMovieTransform = repeated.frame(10);
    assert.ok(vclose(first(2).translation, { x: 0, y: 0, z: 9 }, 1e-12));
    assert.ok(vclose(second(2).translation, { x: 0, y: 1, z: 10 }, 1e-12));
    assert.ok(vclose(first(4).translation, { x: 0, y: 0, z: 10 }, 1e-12));
    assert.ok(vclose(second(4).translation, { x: 0, y: 1, z: 9 }, 1e-12));

    // Reads are a pure function of time.
    const frame: (t: number) => IAutoMovieTransform = tangent.frame(4.2);
    const times: number[] = Array.from({ length: 50 }, (_: unknown, i: number): number => i * 0.37);
    const sequential: IAutoMovieTransform[] = times.map(frame);
    for (const i of [...times.map((_: number, k: number): number => (k * 31) % times.length), 3, 3])
      assert.deepEqual(frame(times[i]!), sequential[i], `read ${i}`);
  });
});

function prepared(speed: number): IAutoMovieMotionConveyor.IPrepared {
  const result = conveyorPrepare({
    path: PATH,
    travel: (t: number): number => speed * t,
    orientation: { type: "tangent", axis: { x: 1, y: 0, z: 0 } },
  });
  if (!result.success) throw new Error(result.errors[0]!.reason);
  return result.value;
}
