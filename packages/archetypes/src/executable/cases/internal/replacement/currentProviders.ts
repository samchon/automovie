import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";

import { assertNear } from "../../../../internal/test/archetypes/assertNear";
import { refusePart } from "../../../../internal/test/archetypes/refusePart";
import { readPartProducts } from "../../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeLocalFrame } from "../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeCord } from "../../../../primitives/media/AutoMovieArchetypeCord";
import { AutoMovieArchetypeSoundAbsorption } from "../../../../primitives/physics/AutoMovieArchetypeSoundAbsorption";
import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBar } from "../../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { IAutoMovieArchetypeSolid } from "../../../../primitives/shapes/IAutoMovieArchetypeSolid";
import { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import { AutoMovieArchetypePackLoad } from "../../../../templates/animals/AutoMovieArchetypePackLoad";
import { AutoMovieArchetypeCookingPot } from "../../../../templates/props/AutoMovieArchetypeCookingPot";
import { AutoMovieArchetypeTabletopSocialProps } from "../../../../templates/props/AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeUmbrella } from "../../../../templates/props/household/AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeUmbrellaRunner } from "../../../../templates/props/household/AutoMovieArchetypeUmbrellaRunner";
import { AutoMovieArchetypeRailCarriage } from "../../../../templates/vehicles/AutoMovieArchetypeRailCarriage";
import { AutoMovieArchetypeWheelService } from "../../../../templates/vehicles/AutoMovieArchetypeWheelService";

function product(part: IAutoMoviePart) {
  const compiler = new AutoMovieCompiler();
  try {
    const result = readPartProducts(compiler, part);
    assert.deepEqual(result.errors, []);
    return result;
  } finally {
    compiler.close();
  }
}

const matter = { material: "wood", weight: { type: "measured", kg: 0.2 } } as const;
const cord = {
  matter: { ...matter, material: "fabric" },
  points: [[0, 0, 0], [1, 0, 0]],
  yields: { type: "cord", matter: { stretch: 5000, bend: 1e-4, twist: 1e-4, damping: 0.05, source: "test" } },
} as const;

function wheel(part: IAutoMoviePart, kg: number, sites: string[]) {
  const result = product(part);
  assertNear(result.weight!.mass, kg, "service mass");
  assert.deepEqual(result.sites!.map(({ id }) => id).sort(), sites);
}

/** The operation is exercised at the public boundary even when its historical subject moved. */
export const CURRENT_PROVIDERS = [
  ["AC34:Equid.equid", "Equid", "part", "default", () => {
    const animal = AutoMovieArchetypeEquid.part();
    assert.equal(animal.uses.drawn!.draw?.family, "jointFrames");
    for (const id of ["poll", "headgear", "leftForeHoof", "rightForeHoof", "leftHindHoof", "rightHindHoof"])
      assert.ok(animal.sites?.[id], id);
    assert.ok(animal.rig?.symmetries?.length);
  }],
  ["AC34:PackLoad.prepare", "PackLoad", "part", "default", () => {
    assertNear(product(AutoMovieArchetypePackLoad.part()).weight!.mass, 24, "two standard loads");
    assertNear(product(AutoMovieArchetypePackLoad.part({ leftKg: 30, rightKg: null })).weight!.mass, 30, "left only");
  }],
  ["AC36:CookingPot.createLid", "CookingPot", "lid", "matter=aluminium", () => {
    const lid = product(AutoMovieArchetypeCookingPot.lid({ diameter: 0.22, matter: "aluminium" }));
    for (const id of ["lidGrip", "seat"]) assert.ok(lid.sites!.some((site) => site.id === id), id);
  }],
  ["AC36:TabletopSocialProps.createDeckOfCards", "TabletopSocialProps", "deckOfCards", "default", () => {
    const deck = AutoMovieArchetypeTabletopSocialProps.deckOfCards(AutoMovieCompiler.collection, { cards: 3 });
    assert.ok(deck.success);
    assert.deepEqual(deck.value.map(({ id }) => id), ["card0", "card1", "card2"]);
    assert.equal(new Set(deck.value.map(({ root }) => root)).size, 3);
    assert.equal(new Set(deck.value.map(({ root }) => root.part)).size, 1);
  }],
  ["AC31:WheelFastener", "WheelService", "partFastener", "default",
    () => wheel(AutoMovieArchetypeWheelService.partFastener(), 0.25, ["drive", "mount"])],
  ["AC31:WheelHub", "WheelService", "partHub", "default",
    () => wheel(AutoMovieArchetypeWheelService.partHub(), 12, ["fastenerMount", "liftMount", "mount"])],
  ["AC31:ServiceJack", "WheelService", "partJack", "default",
    () => wheel(AutoMovieArchetypeWheelService.partJack(), 3, ["grip", "mount"])],
  ["AC31:ServiceWheel", "WheelService", "partWheel", "default",
    () => wheel(AutoMovieArchetypeWheelService.partWheel(), 18, ["leftGrip", "mount", "rightGrip"])],
  ["AC31:LugWrench", "WheelService", "partWrench", "default",
    () => wheel(AutoMovieArchetypeWheelService.partWrench(), 1.5, ["drive", "grip"])],
  ["AC31:RailPlatform", "RailCarriage", "partPlatform", "default", () => {
    const platform = product(AutoMovieArchetypeRailCarriage.partPlatform());
    for (const id of ["platform", "platformEdge"]) assert.ok(platform.sites!.some((site) => site.id === id), id);
  }],
  ["AC12:Mirror.sides", "LocalFrame", "mirrorSides", "across=x", () => {
    const pair = AutoMovieArchetypeLocalFrame.mirrorSides({ id: "legs", across: "x", pairs: [["left", "right"]] });
    assert.deepEqual(pair.parts, [{ from: "left", to: "right" }, { from: "right", to: "left" }]);
    assert.deepEqual(pair.map, { type: "mirror", normal: { x: 1, y: 0, z: 0 }, point: { x: 0, y: 0, z: 0 } });
  }],
  ["AC12:Bar.straight", "Bar", "straight", "by=bottom", () => {
    const bar = product(AutoMovieArchetypeBar.straight({ matter, length: 1, radius: 0.01, by: "bottom" }));
    assertNear(bar.bounds!.size.y, 1, "bar length");
    assertNear(bar.bounds!.size.x, 0.02, "bar diameter");
  }],
  ["AC12:Bar.between", "Bar", "between", "rim=both", () => {
    const horizontal = { matter, from: [0, 0, 0], to: [1, 0, 0], radius: 0.01 } as const;
    refusePart(AutoMovieArchetypeBar.between({ ...horizontal, rim: "both" }), /No finite strut rim meets the specified level/);
    const inclined = product(AutoMovieArchetypeBar.between({ ...horizontal, to: [1, 1, 0], rim: "both" }));
    assertNear(inclined.bounds!.min.y, 0, "lower rim");
    assertNear(inclined.bounds!.max.y, 1, "upper rim");
    assertNear(inclined.weight!.mass, 0.2, "inclined bar mass");
    const bar = product(AutoMovieArchetypeBar.between(horizontal));
    assertNear(bar.bounds!.size.y, 0.02, "transverse diameter");
    assertNear(bar.weight!.mass, 0.2, "bar mass");
  }],
  ["AC12:Bar.bent", "Bar", "bent", "default", () => {
    const bar = product(AutoMovieArchetypeBar.bent({ matter, points: [[0, 0, 0], [1, 0, 0], [1, 1, 0]], radius: 0.01 }));
    assertNear(bar.bounds!.size.z, 0.02, "bent bar diameter");
    assertNear(bar.weight!.mass, 0.2, "bent bar mass");
  }],
  ["AC12:Cord.round", "Cord", "round", "default", () => {
    const round = product(AutoMovieArchetypeCord.round({ ...cord, radius: 0.01 }));
    assertNear(round.bounds!.size.y, 0.02, "cord diameter");
    assertNear(round.bounds!.size.z, 0.02, "cord diameter");
  }],
  ["AC12:Cord.flat", "Cord", "flat", "default", () => {
    const flat = product(AutoMovieArchetypeCord.flat({ ...cord, width: 0.04, thickness: 0.004, across: [0, 0, 1] }));
    assertNear(flat.bounds!.size.y, 0.004, "cord thickness");
    assertNear(flat.bounds!.size.z, 0.04, "cord width");
  }],
  ["AC12:IAutoMovieArchetypeSolid", "IAutoMovieArchetypeSolid", null, "default", () => {
    const solid: IAutoMovieArchetypeSolid = { matter };
    const ball = product(AutoMovieArchetypeTurned.ball({ ...solid, radius: 0.05 }));
    assertNear(ball.weight!.mass, 0.2, "measured solid");
    assertNear(ball.bounds!.size.z, 0.1, "solid diameter");
  }],
  ["AC12:Units", "Units", null, "default", () => {
    const ball = product(AutoMovieArchetypeTurned.ball({
      radius: 6 * AutoMovieArchetypeUnits.INCH,
      matter: { material: "wood", weight: { type: "measured", kg: 16 * AutoMovieArchetypeUnits.OUNCE } },
    }));
    assertNear(ball.bounds!.size.x, 0.3048, "one foot");
    assertNear(ball.weight!.mass, 0.45359237, "one pound");
  }],
  ["AC12:SoundAbsorption", "SoundAbsorption", null, "default", () => {
    const sphere = AutoMovieArchetypeTurned.ball({ matter, radius: 0.1 });
    const material = sphere.element.material;
    assert.equal(material, "wood");
    const surface = AutoMovieArchetypeSoundAbsorption.MATERIALS[material];
    assert.equal(surface, "woodenDoor");
    assert.deepEqual(AutoMovieArchetypeSoundAbsorption.SURFACES[surface].bands.map(({ hz, absorption }) => [hz, absorption]),
      [[125, 0.14], [250, 0.1], [500, 0.06], [1000, 0.08], [2000, 0.1], [4000, 0.1], [8000, 0.1]]);
    assert.equal(AutoMovieArchetypeSoundAbsorption.MATERIALS.steel, null);
  }],
  ["AC36:UmbrellaRunner", "UmbrellaRunner", null, "default", () => {
    const { RIBS, OPEN, STRETCHER_AT, STRETCHER } = AutoMovieArchetypeUmbrellaRunner;
    assert.deepEqual([RIBS, OPEN, STRETCHER_AT, STRETCHER], [8, 75, 0.3, 0.35]);
    const result = product(AutoMovieArchetypeUmbrella.part({
      build: { ribs: RIBS, opening: OPEN, stretcherAt: STRETCHER_AT, stretcher: STRETCHER },
    }));
    assert.deepEqual(Object.keys(result.controls!).filter((key) => /^rib\d+$/.test(key)).sort(),
      ["rib0", "rib1", "rib2", "rib3", "rib4", "rib5", "rib6", "rib7"]);
  }],
] as const;
