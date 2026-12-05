import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineWaterSurface } from "../index";

test("resolve a short wave's normal even below film position resolution", (): void => {
  const wavelength: number = 0.012;
  const wavenumber: number = (2 * Math.PI) / wavelength;
  const level: number = 2;
  const steepness: number = 0.35;
  const amplitude: number = steepness / wavenumber;
  // A half-degree phase error moves height by less than amplitude * π/360.
  const heightTolerance: number = 6e-6;
  const prepared = AutoMovieEngineWaterSurface.prepare({
    type: "gerstner",
    level,
    waves: [
      {
        amplitude,
        length: wavelength,
        direction: { x: 1, y: 0, z: 0 },
        phase: 90,
        steepness,
      },
    ],
  });
  if (!prepared.success) throw new Error(prepared.fix);

  const displacedX: number = -amplitude;
  const norm: number = Math.hypot(steepness, 1);
  const expected: IAutoMovieVector3 = {
    x: steepness / norm,
    y: 1 / norm,
    z: 0,
  };
  const surface = prepared.value.at(displacedX, 0, 0);
  assert.equal(
    (() =>
    nclose(surface.height, level, heightTolerance) &&
    vclose(surface.normal, expected, 0.001))(),
    true,
    "world geometry at the displaced quadrature",
  );

  const ground = prepared.value.ground(0);
  const paired = ground.sample!(displacedX, 0);
  const normal = ground.normal!(displacedX, 0);
  assert.equal(
    (() =>
    nclose(ground.height(displacedX, 0), level, heightTolerance) &&
    nclose(paired.height, level, heightTolerance) &&
    paired.normal !== null &&
    normal !== null &&
    vclose(paired.normal, expected, 0.001) &&
    vclose(normal, expected, 0.001))(),
    true,
    "bound ground keeps the short-wave normal",
  );
});
