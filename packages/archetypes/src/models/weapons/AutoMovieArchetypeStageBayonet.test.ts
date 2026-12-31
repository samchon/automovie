import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeLongGun } from "./AutoMovieArchetypeLongGun";
import { AutoMovieArchetypeStageBayonet } from "./AutoMovieArchetypeStageBayonet";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());

function pieceParts(model: IAutoMovieModelPublication.IRest, piece: string): string[] {
  const matched = model.parts
    .filter(
      ({ id, name }) =>
        name === piece || id === piece || id === `${piece}:${piece}` || id.startsWith(`["${piece}:${piece}",`),
    )
    .map(({ id }) => id);
  assert.ok(matched.length > 0, piece);
  return matched;
}

test("slides its socket over the musket's barrel with half a millimetre to spare all round", (): void => {
  for (const barrelRadius of [undefined, 0.013]) {
    const musket = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePart.model(
          `musket-${barrelRadius ?? "default"}`,
          AutoMovieArchetypePart.use(
            AutoMovieArchetypeLongGun.part({
              kind: "musket",
              model: "shortLand",
              ...(barrelRadius === undefined ? {} : { build: { barrelRadius } }),
            }),
          ),
        ),
      ),
    );
    const musketReader = requireArchetypeFixture(
      compiler.model.prepare(musket, { tables: ["extent"], sites: [] }),
    );
    const radius: number =
      archetypeExtent(musketReader, "y", pieceParts(musket.model, "barrel")).size / 2;
    const bayonetPart = AutoMovieArchetypeStageBayonet.part({
      ...(barrelRadius === undefined ? {} : { barrelRadius }),
    });
    const bayonet = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePart.model(`bayonet-${barrelRadius ?? "default"}`, AutoMovieArchetypePart.use(bayonetPart)),
      ),
    );
    const mount = bayonet.model.affordances.find((site) => site.id === "mount")!;
    assert.ok(mount.surface?.type === "patch" && mount.surface.outline.length >= 3);
    const bore: number = Math.max(
      ...mount.surface.outline.map(({ x, z }) => Math.hypot(x, z)),
    );
    assert.ok(Math.abs(bore - (radius + 0.0005)) <= 1e-9, `bore ${bore} vs ${radius + 0.0005}`);
  }
});

test("takes the musket's stud into its slot with the socket's front end at the muzzle", (): void => {
  const musket = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypePart.model("musket-stud", AutoMovieArchetypePart.use(AutoMovieArchetypeLongGun.part({ kind: "musket", model: "shortLand" }))),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(musket, { tables: ["extent"], sites: [] }),
  );
  const { slot, slotEnd, socket, gap, wall } =
    AutoMovieArchetypeStageBayonet.BUILD;
  const muzzle: number = musket.model.affordances.find(
    (site) => site.id === "bayonet",
  )!.frame.translation.z;
  const studParts = pieceParts(musket.model, "stud");
  const along = archetypeExtent(reader, "z", studParts);
  assert.ok(archetypeExtent(reader, "x", studParts).size < slot);
  assert.ok(muzzle - along.high > slotEnd);
  assert.ok(muzzle - along.low < socket);
  // It stands on the barrel and up through the socket's wall.
  const barrel = archetypeExtent(reader, "y", pieceParts(musket.model, "barrel"));
  const up = archetypeExtent(reader, "y", studParts);
  assert.ok(Math.abs(up.low - barrel.high) <= 1e-9);
  assert.ok(up.size > gap + wall);
});

test("opens the socket at the crank's rear end, hung from the crank's top, and holds it at its middle", (): void => {
  const bayonetPart = AutoMovieArchetypeStageBayonet.part();
  const bayonet = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model("bayonet-crank", AutoMovieArchetypePart.use(bayonetPart))),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(bayonet, { tables: ["extent"], sites: [] }),
  );
  const mouth = bayonet.model.affordances.find((site) => site.id === "mount")!
    .frame.translation;
  const crank = archetypeExtent(reader, "y", pieceParts(bayonet.model, "crank"));
  const socketParts = [
    ...pieceParts(bayonet.model, "socket-slotted"),
    ...pieceParts(bayonet.model, "socket-ring"),
  ];
  const height = archetypeExtent(reader, "y", socketParts);
  assert.ok(Math.abs(height.high - crank.high) <= 1e-12);
  const handle = bayonet.model.affordances.find((site) => site.id === "grip")!
    .frame.translation;
  assert.ok(Math.abs(handle.y - (height.low + height.high) / 2) <= 1e-12);
  assert.ok(Math.abs(handle.z - mouth.z) <= 1e-12);
  assertPartDualDetail({ bayonet: bayonetPart });
});

test("reports a nonpositive blade or barrel radius", (): void => {
  refusePart(AutoMovieArchetypeStageBayonet.part({ blade: 0 }), /positive|volume|zero|blade/i);
  refusePart(AutoMovieArchetypeStageBayonet.part({ barrelRadius: -0.01 }), /positive|radius|bore/i);
});

test("draws the socket bore from both the caller's barrel and the stated radial gap", () => {
  for (const [barrelRadius, gap, expected] of [[0.012, 0.001, 0.026], [0.016, 0.002, 0.036]] as const) {
    const bayonet = AutoMovieArchetypeStageBayonet.create({ barrelRadius, build: { gap, crank: 0.065 } });
    const sizes = requireArchetypeFixture(compiler.model.product(bayonet, { type: "dimensions" }));
    assert.ok(Math.abs(sizes["bore"]! - expected) <= 1e-9);
    const sites = requireArchetypeFixture(compiler.model.product(bayonet, { type: "affordances" }));
    const mount = sites.find(({ id }) => id === "mount")!;
    assert.deepEqual(mount.frame.translation, { x: 0, y: 0, z: -0.065 });
  }
});
