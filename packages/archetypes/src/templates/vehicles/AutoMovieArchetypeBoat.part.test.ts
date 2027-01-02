import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeFinish } from "../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Boat snapshots hull and lock drawings once without crossing sides", () => {
  const stem = AutoMovieArchetypeFinish.turned({ meridian: [[1, 0], [1, 1]] });
  const shank = AutoMovieArchetypeFinish.turned({ meridian: [[0.9, 0], [1, 1]] });
  const reads: string[] = [];
  const drawings = {
    get "body-stem"() { reads.push("stem"); return stem; },
    get "leftOarlock-shank"() { reads.push("shank"); return shank; },
    get [Symbol.iterator](): never { throw new Error("drawing names must be strings"); },
  };
  const boat = AutoMovieArchetypeBoat.part({ kind: "rowboat", drawings });
  assert.deepEqual(reads, ["stem", "shank"]);
  const drawn = boat.uses.drawn!.part;
  assert.ok(drawn.type === "assembly");
  const hull = drawn.uses.hull!.part;
  assert.ok(hull.type === "assembly");
  const base = hull.uses.stem!.part;
  const left = drawn.uses.leftOarlock_shank!.part;
  const right = drawn.uses.rightOarlock_shank!.part;
  assert.ok(base.type === "leaf" && left.type === "leaf" && right.type === "leaf");
  assert.equal(base.drawing, stem);
  assert.equal(left.drawing, shank);
  assert.equal(right.drawing, undefined);
});

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Boat declares default rowboat sites, oar controls and mass", () => {
  const part = AutoMovieArchetypeBoat.part();
  const product = read(part);
  for (const id of ["bow", "stern", "gunwale", "inside", "thwart0"]) {
    assert.ok(product.sites?.some((s) => s.id === id), `published site: ${id}`);
  }
  assert.ok(product.controls !== null && "leftOarlock" in product.controls, "leftOarlock control");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
  assert.ok(part.type === "assembly" && part.uses.drawn?.draw, "uses.drawn carries draw");
});

test("Boat supports rowboat models including whitehall17 with awaited draft", () => {
  const thames = read(AutoMovieArchetypeBoat.part({ kind: "rowboat", model: "thamesSkiff" }));
  const whitehall = read(AutoMovieArchetypeBoat.part({ kind: "rowboat", model: "whitehallSkiff" }));
  assert.ok(whitehall.bounds!.size.z > thames.bounds!.size.z, "whitehallSkiff longer than thamesSkiff");

  const awaited = readPartProducts(compiler, AutoMovieArchetypeBoat.part({ kind: "rowboat", model: "whitehall17" }));
  assert.ok(awaited.errors.length > 0, "whitehall17 requires draft");
  const supplied = read(AutoMovieArchetypeBoat.part({ kind: "rowboat", model: "whitehall17", draft: 0.15 }));
  assert.ok(supplied.bounds!.size.z > whitehall.bounds!.size.z, "whitehall17 longer than whitehallSkiff");
});

test("Boat supports canoe models including prospector16 layups, discovery169, spiritII and minnesotaII", () => {
  for (const layup of ["fiberglass", "tuffStuff", "tuffStuffExpedition", "aramidLite", "blueSteel"] as const) {
    const p = read(AutoMovieArchetypeBoat.part({ kind: "canoe", model: "prospector16", layup }));
    assert.ok((p.weight?.mass ?? 0) > 0, `prospector16 ${layup} mass`);
  }
  const disc = read(AutoMovieArchetypeBoat.part({ kind: "canoe", model: "discovery169" }));
  const spirit = read(AutoMovieArchetypeBoat.part({ kind: "canoe", model: "spiritII", layup: "superLite" }));
  const minn = read(AutoMovieArchetypeBoat.part({ kind: "canoe", model: "minnesotaII", layup: "intekCarbon" }));
  assert.ok(minn.bounds!.size.z > spirit.bounds!.size.z, "minnesotaII longer than spiritII");
  assert.ok((disc.weight?.mass ?? 0) > (spirit.weight?.mass ?? 0), "polyethylene heavier than superLite");
});

test("Boat supports launch with counted thwarts and oars:none", () => {
  const launch = read(AutoMovieArchetypeBoat.part({ kind: "launch", thwarts: 3 }));
  assert.ok((launch.weight?.mass ?? 0) > 0, "launch mass");
  assert.ok(launch.sites?.some((s) => s.id === "thwart0" || s.id === "thwart1"), "launch thwart site");

  const noOars = read(AutoMovieArchetypeBoat.part({ kind: "rowboat", oars: "none" }));
  assert.ok(noOars.controls === null || !("leftOarlock" in noOars.controls), "no oarlock control when oars:none");
});

test("Boat responds to length and binds symbolic length from its enclosing draw", () => {
  const base = read(AutoMovieArchetypeBoat.part());
  const numeric = read(AutoMovieArchetypeBoat.part({ kind: "rowboat", length: 5 }));
  assert.ok(Math.abs(numeric.bounds!.size.z - base.bounds!.size.z) > 1e-6, "bounds change");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeBoat.part({ kind: "rowboat", length: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 5 } },
    }),
  );
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("Boat forwards faulty length and unread bladeWidth with oars:none to the compiler", () => {
  const faulty = readPartProducts(compiler, AutoMovieArchetypeBoat.part({ kind: "rowboat", length: -1 }));
  assert.ok(faulty.errors.length > 0, "compiler finding");

  const unused = AutoMovieGeometryModel.findUnreadNames({
    id: "boat",
    root: AutoMovieArchetypePart.use(AutoMovieArchetypeBoat.part({ kind: "rowboat", oars: "none", bladeWidth: 0.12 })),
  });
  assert.ok(unused.success && unused.value.items.some(({ name }) => name === "bladeWidth"), "reports unused bladeWidth when oars:none");
});
