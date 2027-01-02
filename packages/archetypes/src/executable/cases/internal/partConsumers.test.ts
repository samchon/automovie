import { AutoMovieGeometryModel, type IAutoMovieGeometryUnreadNames } from "@automovie/geometry";
import type { IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeSandbag } from "../../../templates/architecture/AutoMovieArchetypeSandbag";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTabletopSocialProps } from "../../../templates/props/AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeSpacecraft } from "../../../templates/vehicles/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypeBoat } from "../../../templates/vehicles/AutoMovieArchetypeBoat";
import { additionalPartConsumers } from "./additionalPartConsumers";

/** Observe the authored use before compilation removes choices, laws and quantity bindings. */
function unread(id: string, part: IAutoMoviePart | IAutoMoviePartUse): readonly IAutoMovieGeometryUnreadNames.IItem[] {
  const root = "part" in part ? part : AutoMovieArchetypePart.use(part);
  const result = AutoMovieGeometryModel.findUnreadNames({ id, root });
  if (!result.success) assert.fail(`${id}: ${JSON.stringify(result.errors)}`);
  const { items } = result.value;
  const warnings = (result.warnings ?? []).filter(({ producer }) => producer === "model.unread");
  assert.deepEqual(
    warnings.map(({ value, segments, severity }) => [value, segments, severity]),
    items.map(({ name, segments }) => [name, segments, "warning"]),
    id,
  );
  const paths = new Set(items.map(({ segments }) => JSON.stringify(segments)));
  assert.equal(paths.size, items.length, `${id} reports each declaration once`);
  return items;
}

function changeUse(
  assembly: IAutoMoviePartAssembly,
  name: string,
  change: (use: IAutoMoviePartUse) => IAutoMoviePartUse,
): IAutoMoviePartAssembly {
  const use = assembly.uses[name];
  assert.ok(use, name);
  return { ...assembly, uses: { ...assembly.uses, [name]: change(use) } };
}

function changeAssembly(
  assembly: IAutoMoviePartAssembly,
  name: string,
  change: (part: IAutoMoviePartAssembly) => IAutoMoviePartAssembly,
): IAutoMoviePartAssembly {
  return changeUse(assembly, name, (use) => {
    assert.equal(use.part.type, "assembly");
    return { ...use, part: change(use.part) };
  });
}

test("traces sandbagSag through its published alias to the coupling", () => {
  const part = AutoMovieArchetypeSandbag.part({ sag: 0.1 });
  const detached = changeAssembly(part, "drawn", (body) => {
    assert.ok(body.rig);
    return { ...body, rig: { ...body.rig, couplings: [] } };
  });
  const controls = (root: IAutoMoviePart) =>
    unread("sandbagSag", root).filter((item) => item.kind === "control");
  assert.deepEqual(controls(detached), [{
    kind: "control", name: "sandbagSag", segments: ["root", "part", "uses", "drawn", "part", "controls", "sandbagSag"],
  }]);
  assert.deepEqual(controls(part), []);
});

test("an author can still find a measurement stated for an absent fitting", () => {
  const blade = { kind: "rowboat", bladeWidth: 0.12 } as const;
  const deck = { walkwayLength: 3.5 };
  for (const [name, bare, stated, fitted] of [
    ["bladeWidth", AutoMovieArchetypeBoat.part({ kind: "rowboat", oars: "none" }),
      AutoMovieArchetypeBoat.part({ ...blade, oars: "none" }), AutoMovieArchetypeBoat.part(blade)],
    ["walkwayLength", AutoMovieArchetypeSpacecraft.part({ walkway: false }),
      AutoMovieArchetypeSpacecraft.part({ ...deck, walkway: false }), AutoMovieArchetypeSpacecraft.part(deck)],
  ] as const) {
    assert.deepEqual(unread(name, bare), []);
    assert.deepEqual(unread(name, stated), [{
      kind: "size", name, segments: ["root", "part", "uses", "drawn", "bindings", name],
    }]);
    assert.deepEqual(unread(name, fitted), []);
  }
});

test("checks templates and standalone builders with their own public inputs", () => {
  const reports: string[] = [];
  const read = (id: string, part: IAutoMoviePart | IAutoMoviePartUse) => {
    for (const { kind, name, segments } of unread(id, part))
      reports.push(`${id} ${kind} ${name} at ${segments.join(".")}`);
  };
  for (const [id, part] of Object.entries(additionalPartConsumers())) read(id, part);
  const { value: cards } = AutoMovieArchetypeTabletopSocialProps.deckOfCards(AutoMovieCompiler.collection, { cards: 2 });
  assert.equal(cards.length, 2);
  for (const card of cards) read(card.id, card.root);
  assert.deepEqual(reports, []);
});
