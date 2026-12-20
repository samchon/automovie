import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStageBladeCarrier } from "./AutoMovieArchetypeStageBladeCarrier";

type Carrier = Extract<ReturnType<typeof AutoMovieArchetypeStageBladeCarrier.create>, { success: true }>["value"];

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-12, `${label}: ${got}, ${wanted} expected`);
}

function out(carrier: Carrier, site: "mouth" | "belt"): IAutoMovieVector3 {
  return AutoMovieGeometryQuaternion.rotateVector(carrier.affordance(site).frame.rotation, { x: 0, y: 1, z: 0 });
}

describe("AutoMovieArchetypeStageBladeCarrier", (): void => {
  for (const kind of ["scabbard", "sheath"] as const)
    test(`closes a ${kind}'s body under a lipped throat at its drawn length, the mouth on top and the hook to the wearer`, (): void => {
      for (const seed of [0, 7]) {
        const carrier: Carrier = requireArchetypeFixture(AutoMovieArchetypeStageBladeCarrier.create({ kind }, seed));
        const { length, width, thickness, mass } = carrier.dimensions;
        const label: string = `${kind}@${seed}`;
        near(archetypeExtent(carrier, "y").low, 0, `${label} on its tip at the origin`);
        near(archetypeExtent(carrier, "y").high, length!, `${label} length`);
        near(carrier.body.mass, mass!, `${label} mass`);

        const body = { x: archetypeExtent(carrier, "x", ["body"]), z: archetypeExtent(carrier, "z", ["body"]) };
        near(body.x.size, thickness!, `${label} body thickness`);
        near(body.z.size, width!, `${label} body width`);
        const throat = {
          x: archetypeExtent(carrier, "x", ["throat"]),
          y: archetypeExtent(carrier, "y", ["throat"]),
          z: archetypeExtent(carrier, "z", ["throat"]),
        };
        near(throat.y.low, archetypeExtent(carrier, "y", ["body"]).high, `${label} throat on the body`);
        near(throat.y.high, length!, `${label} throat at the top`);
        const lip: number = throat.x.size - body.x.size;
        assert.ok(lip > 0, `${label} the throat stands out past the body: ${lip}`);
        near(throat.z.size - body.z.size, lip, `${label} one lip all round`);
        near(throat.x.low + throat.x.high, body.x.low + body.x.high, `${label} throat centred over the body across X`);
        near(throat.z.low + throat.z.high, body.z.low + body.z.high, `${label} throat centred over the body across Z`);

        const mouth = carrier.affordance("mouth");
        assert.equal(mouth.kind, "socket");
        near(mouth.frame.translation.x, (throat.x.low + throat.x.high) / 2, `${label} mouth x`);
        near(mouth.frame.translation.y, throat.y.high, `${label} mouth on the throat's top`);
        near(mouth.frame.translation.z, (throat.z.low + throat.z.high) / 2, `${label} mouth z`);
        near(out(carrier, "mouth").y, 1, `${label} mouth faces up`);

        const belt = carrier.affordance("belt");
        assert.equal(belt.kind, "hook");
        near(belt.frame.translation.x, throat.x.low, `${label} hook on the throat's wearer face`);
        near(belt.frame.translation.y, (throat.y.low + throat.y.high) / 2, `${label} hook at the throat's middle`);
        near(belt.frame.translation.z, (throat.z.low + throat.z.high) / 2, `${label} hook z`);
        near(out(carrier, "belt").x, -1, `${label} hook faces the wearer`);
      }
    });
});
