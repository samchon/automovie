import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TEXTILE_INPUTS } from "../../../executable/cases/internal/TEXTILE_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeScenicStandard } from "./AutoMovieArchetypeScenicStandard";

/** The stage's positioned-contact tolerance, metres. */
const MILLIMETRE: number = 0.001;
const { mass: STD_MASS, ...STD_DIMS } = TEXTILE_INPUTS.standard;

function close(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= MILLIMETRE,
    `${label}: ${actual} is not ${expected}`,
  );
}

test("lays every kind's upright face on the head's outer face", (): void => {
  const entries = AutoMovieArchetypeScenicStandard.KINDS.flatMap((kind) =>
    ([1, 2, 3] as const).map(
      (seed) =>
        [
          `${kind}-${seed}`,
          AutoMovieArchetypeScenicStandard.part({
            kind,
            ...STD_DIMS,
            kg: STD_MASS,
            length: 1.3 + seed * 0.2,
          }),
        ] as const,
    ),
  );
  const fixture = openPartFixture(Object.fromEntries(entries));
  try {
    for (const [id] of entries) {
      const ref = { type: "reference", target: "part-model", id } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const panelParts = scene.parts
        .map(({ id: pid }) => pid)
        .filter((pid) => pid === "panel" || pid.startsWith("panel:"));
      const face = affordances.find((a) => a.id === "face");
      assert.ok(face !== undefined && face.surface?.type === "patch");
      const out = AutoMovieGeometryQuaternion.rotateVector(
        face.frame.rotation,
        AutoMovieGeometryVector3.create(0, 1, 0),
      );
      const reading = AutoMovieGeometryQuaternion.rotateVector(
        face.frame.rotation,
        AutoMovieGeometryVector3.create(0, 0, -1),
      );
      close(out.z, 1, `${id} out +Z`);
      close(reading.y, 1, `${id} upright`);
      close(face.frame.translation.z, archetypeExtent(reader, "z", panelParts).high, `${id} on head front`);
    }
  } finally {
    fixture.close();
  }
});

test("grounds the shaft, mounts a square or round head on its front and grips its clear length below the head", (): void => {
  const fixture = openPartFixture(
    Object.fromEntries(
      AutoMovieArchetypeScenicStandard.KINDS.map((kind) => [
        kind,
        AutoMovieArchetypeScenicStandard.part({ kind, ...STD_DIMS, kg: STD_MASS }),
      ]),
    ),
  );
  try {
    for (const kind of AutoMovieArchetypeScenicStandard.KINDS) {
      const ref = { type: "reference", target: "part-model", id: kind } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const shaft = archetypeExtent(reader, "y", partsOf("shaft"));
      const panel = archetypeExtent(reader, "y", partsOf("panel"));
      const shaftX = archetypeExtent(reader, "x", partsOf("shaft"));
      const panelZ = archetypeExtent(reader, "z", partsOf("panel"));
      close(panel.size, TEXTILE_INPUTS.standard.headSpan, `${kind} head height`);
      close(archetypeExtent(reader, "x", partsOf("panel")).size, TEXTILE_INPUTS.standard.headSpan, `${kind} head width`);
      close(panelZ.size, TEXTILE_INPUTS.standard.faceDepth, `${kind} face depth`);
      close(panelZ.low, archetypeExtent(reader, "z", partsOf("shaft")).high, `${kind} head on the shaft's front`);
      close(shaft.low, 0, `${kind} grounded`);
      close(shaft.high, TEXTILE_INPUTS.standard.length, `${kind} length`);
      close(shaftX.size, TEXTILE_INPUTS.standard.shaftDiameter, `${kind} shaft`);
      const grip = affordances.find(({ id }) => id === "grip");
      assert.ok(grip !== undefined && grip.surface?.type === "line");
      const gripLen: number = Math.abs(grip.surface.points[1]!.x - grip.surface.points[0]!.x);
      close(2 * grip.surface.radius, shaftX.size, `${kind} grip aperture`);
      close(grip.frame.translation.y - gripLen / 2, shaft.low, `${kind} grip low end`);
      close(grip.frame.translation.y + gripLen / 2, panel.low, `${kind} grip high end`);
    }
  } finally {
    fixture.close();
  }
});

test("sets a banner's crossbarDiameter from the stated value and defaults to shaftDiameter", (): void => {
  const fixture = openPartFixture({
    stock: AutoMovieArchetypeScenicStandard.part({ kind: "banner", ...STD_DIMS, kg: STD_MASS }),
    slim: AutoMovieArchetypeScenicStandard.part({
      kind: "banner",
      ...STD_DIMS,
      kg: STD_MASS,
      crossbarDiameter: 0.024,
    }),
  });
  try {
    for (const [id, expected] of [
      ["stock", TEXTILE_INPUTS.standard.shaftDiameter],
      ["slim", 0.024],
    ] as const) {
      const ref = { type: "reference", target: "part-model", id } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const barParts = scene.parts
        .map(({ id: pid }) => pid)
        .filter((pid) => pid === "crossbar" || pid.startsWith("crossbar:"));
      close(archetypeExtent(reader, "y", barParts).size, expected, `${id} crossbarDiameter`);
    }
  } finally {
    fixture.close();
  }
});
