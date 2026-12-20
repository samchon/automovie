import { AutoMovieGeometryConstructionViews } from "@automovie/geometry";
import assert from "node:assert/strict";

import type {
  IAutoMovieConstructionParallelAxis,
  IAutoMovieHumanSourceDefinition,
  IAutoMovieHumanTrunkConnection,
  IAutoMovieViewAxisJet,
  IAutoMovieViewPart,
} from "@automovie/interface";
import { test } from "vitest";

import { humanConstructionViewOf } from "../../construction/construction-view/humanConstructionViewOf";
import { humanTrunkAxisCreate } from "../trunk-axis/humanTrunkAxisCreate";
import { humanTrunkConnectionApply } from "./humanTrunkConnectionApply";

test("neck attachment preserves the metre partition and physical derivatives", (): void => {
  const station: number = 1001;
  const metres: number = station * 0.001;
  assert.notEqual(metres * 1000, station);
  function curve(value: number): IAutoMovieViewPart.IOutline {
    return {
      knots: [
        { site: "lower", station: 800.5, value },
        { site: "middle", station: 900.5, value },
        { site: "neck", station, value },
      ],
    };
  }
  const built: ReturnType<typeof humanTrunkAxisCreate> = humanTrunkAxisCreate(curve(-50), curve(50), {});
  assert.ok(built.success);
  const axis: IAutoMovieConstructionParallelAxis = built.value.axis;
  const frame: ReturnType<typeof AutoMovieGeometryConstructionViews.frame> = AutoMovieGeometryConstructionViews.frame(axis);
  assert.ok(frame.success);
  const part: IAutoMovieViewPart = {
    name: "trunk",
    axis: frame.value,
    stations: [800.5, 900.5, station],
    front: { positive: curve(50), negative: curve(-50) },
    side: { positive: curve(50), negative: curve(-50) },
    fullness: { kind: "shoulder", shoulder: curve(0.4) },
    order: 8,
    samples: 16,
  };
  const definition: IAutoMovieHumanSourceDefinition = { part, view: humanConstructionViewOf(part, axis), diagnostics: [] };
  const connection: IAutoMovieHumanTrunkConnection.IDefinition = {
    boundary: {
      y: station,
      frame: { origin: [12, station, 0], u: [1, 0, 0], v: [0, 0, 1] },
      frameSlopes: { origin: [0.125, 1, 0], u: [0, 0, 0], v: [0, 0, 0] },
      frameCurvatures: { origin: [-0.002, 0, 0], u: [0, 0, 0], v: [0, 0, 0] },
    },
    field: {
      kind: "native",
      inputs: {
        extents: [[50, 0, 0], [50, 0, 0], [50, 0, 0], [50, 0, 0]],
        shoulders: [[0.4, 0, 0], [0.4, 0, 0], [0.4, 0, 0], [0.4, 0, 0]],
      },
    },
  };
  const result: IAutoMovieHumanSourceDefinition = humanTrunkConnectionApply(definition, connection);
  assert.deepEqual(result.diagnostics, []);
  assert.ok(result.part && result.view?.axis.type === "parallel");
  const axisX: IAutoMovieConstructionParallelAxis["origin"]["x"] = result.view.axis.origin.x;
  assert.equal(axisX.knots.at(-1)!.station, metres);
  assert.equal(axisX.knots.at(-1)!.value, 0.012);
  const jet: IAutoMovieViewAxisJet.IJet | null = result.part.axis.jet!(station);
  assert.ok(jet);
  // Allow rounding through the metre and mm transforms for position in mm,
  // dimensionless slope and curvature per mm at the prescribed endpoint.
  assert.ok(Math.abs(jet.value.origin[0] - 12) < 1e-12);
  assert.ok(Math.abs(jet.first.origin[0] - 0.125) < 1e-14);
  assert.ok(Math.abs(jet.second.origin[0] + 0.002) < 1e-15);
  assert.equal(result.part.axis.jet!(900)!.value.origin[0], 0);

  // Neither a different metre partition nor a different mm source that
  // rounds to the same metre station can substitute for the named knot.
  const knot: typeof axisX.knots[number] = axis.origin.x.knots.at(-1)!;
  assert.equal(knot.station, metres);
  assert.equal(knot.value, 0);
  knot.station = metres + Number.EPSILON;
  const displaced: IAutoMovieHumanSourceDefinition = humanTrunkConnectionApply(definition, connection);
  assert.equal(displaced.part, null);
  assert.match(displaced.diagnostics[0]!.detail, /existing source partition/);
  knot.station = metres;
  connection.boundary.y = metres * 1000;
  assert.equal(connection.boundary.y * 0.001, metres);
  const changed: IAutoMovieHumanSourceDefinition = humanTrunkConnectionApply(definition, connection);
  assert.equal(changed.part, null);
  assert.match(changed.diagnostics[0]!.detail, /named connection/);
});
