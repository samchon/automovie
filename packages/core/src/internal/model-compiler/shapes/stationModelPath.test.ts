import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelEllipticArc,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { sampleModelArc } from "./sampleModelArc";
import { stationModelPath } from "./stationModelPath";

const LOOP: IAutoMovieModelEllipticArc = {
  center: { x: 0.1, y: 0.2 },
  radii: { x: 0.08, y: 0.12 },
  from: -90,
  to: 270,
  segments: 24,
};

const CUFF: IAutoMovieModelEllipticArc = {
  center: { x: 0, y: 0 },
  radii: { x: 0.05, y: 0.05 },
  from: 180,
  to: 360,
  segments: 4,
  touch: "face",
};

function place(arc: IAutoMovieModelEllipticArc, angle: number) {
  const { position, rotation } = stationModelPath(
    { points: [arc] },
    { arc: 0, angle },
  );
  const axis = (local: IAutoMovieVector3): IAutoMovieVector3 =>
    rotateVector(rotation, local);
  return {
    position,
    along: axis({ x: 1, y: 0, z: 0 }),
    out: axis({ x: 0, y: 1, z: 0 }),
  };
}

describe("stationModelPath", () => {
  it("stands on the back of a necklace, facing out of its loop", () => {
    const back = place(LOOP, -90);
    assert.ok(vclose(back.position, { x: 0.1, y: 0.08, z: 0 }, 1e-12));
    assert.ok(vclose(back.along, { x: 1, y: 0, z: 0 }, 1e-12));
    assert.ok(vclose(back.out, { x: 0, y: -1, z: 0 }, 1e-12));
  });

  it("is square to the ellipse, not to its radius, away from its axes", () => {
    const { position, along, out } = place(LOOP, 40);
    const normal: number = Math.hypot(
      (position.x - 0.1) / 0.08 ** 2,
      (position.y - 0.2) / 0.12 ** 2,
    );
    assert.ok(nclose(out.x, (position.x - 0.1) / 0.08 ** 2 / normal, 1e-12));
    assert.ok(nclose(out.y, (position.y - 0.2) / 0.12 ** 2 / normal, 1e-12));
    assert.ok(nclose(along.x * out.x + along.y * out.y, 0, 1e-12));
  });

  it("gives a corner of the bars at that corner's angle", () => {
    for (const arc of [LOOP, CUFF]) {
      const corners = sampleModelArc(arc);
      const step: number = (arc.to - arc.from) / arc.segments;
      corners.forEach(({ x, y }, k): void =>
        assert.ok(
          vclose(place(arc, arc.from + k * step).position, { x, y, z: 0 }, 1e-12),
        ),
      );
    }
  });

  it("runs the way its arc runs and faces out either way", () => {
    const there = place(CUFF, 270);
    const back = place({ ...CUFF, from: 360, to: 180 }, 270);
    assert.ok(vclose(there.along, { x: 1, y: 0, z: 0 }, 1e-12));
    assert.ok(vclose(back.along, { x: -1, y: 0, z: 0 }, 1e-12));
    assert.ok(vclose(back.out, there.out, 1e-12));
    assert.ok(vclose(back.position, there.position, 1e-12));
  });

  it("counts arcs alone and refuses one the path has not", () => {
    const points = [{ x: 0, y: 0, z: 0 }, LOOP, CUFF];
    const { position } = stationModelPath({ points }, { arc: 1, angle: 270 });
    assert.ok(position.x < 1e-12 && position.y < -0.05);
    assert.throws(() => stationModelPath({ points }, { arc: 2, angle: 0 }), /2 arcs/);
    assert.throws(
      () => stationModelPath({ points }, { arc: 0, angle: NaN }),
      /not finite/,
    );
  });
});
