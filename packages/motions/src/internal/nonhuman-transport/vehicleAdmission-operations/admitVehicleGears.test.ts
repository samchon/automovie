import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVehicle } from "@automovie/interface";


import { admitVehicleGears } from "./admitVehicleGears";

test("requires one gear and locates the first invalid tooth count", () => {
  const gear: IAutoMovieVehicle.IGear = { chainring: 32, sprocket: 16 };
  const drive: IAutoMovieVehicle.IChain = {
    crank: "crank",
    driven: "rear",
    gears: [gear],
  };
  assert.equal(admitVehicleGears(drive), null);
  assert.equal(
    admitVehicleGears({ ...drive, gears: [] })?.errors[0]?.path,
    "$input.vehicle.chain.gears",
  );
  const refusal = admitVehicleGears({
    ...drive,
    gears: [gear, { chainring: 32, sprocket: 5.5 }],
  });
  assert.equal(refusal?.errors[0]?.path, "$input.vehicle.chain.gears[1].sprocket");
  assert.equal(refusal?.errors[0]?.value, 5.5);
});
