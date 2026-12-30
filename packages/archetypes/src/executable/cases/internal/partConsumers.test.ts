import { AutoMovieGeometryModel, type IAutoMovieGeometryUnreadNames } from "@automovie/geometry";
import type { IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";
import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeDoor as Door } from "../../../models/architecture/building/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeElevator as Elevator } from "../../../models/architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetypeGate as Gate } from "../../../models/architecture/building/AutoMovieArchetypeGate";
import { AutoMovieArchetypeMovingWalkway as Walkway } from "../../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import { AutoMovieArchetypeStairs as Stairs } from "../../../models/architecture/building/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeWindow as Window } from "../../../models/architecture/building/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeRamp as Ramp } from "../../../models/architecture/structure/AutoMovieArchetypeRamp";
import { AutoMovieArchetypeSandbag as Sandbag } from "../../../models/architecture/structure/AutoMovieArchetypeSandbag";
import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeComb as Comb } from "../../../models/props/household/AutoMovieArchetypeComb";
import { AutoMovieArchetypeTabletopSocialProps as Cards } from "../../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeSpacecraft as Spacecraft } from "../../../models/vehicles/air/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypeCar as Car } from "../../../models/vehicles/land/AutoMovieArchetypeCar";
import { AutoMovieArchetypeBoat as Boat } from "../../../models/vehicles/water/AutoMovieArchetypeBoat";
import { additionalPartConsumers } from "./additionalPartConsumers";
import { collectCommittedPartFamilies } from "./collectCommittedPartFamilies";
import { readArchetypeMigration } from "./readArchetypeMigration";

/** Observe the authored use before compilation removes choices, laws and quantity bindings. */
function unread(id: string, part: IAutoMoviePart | IAutoMoviePartUse): readonly IAutoMovieGeometryUnreadNames.IItem[] {
  const root = "part" in part ? part : A.use(part);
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

for (const [name, part] of [
  ["release", Gate.part({ kind: "speedGate" })],
  ["sandbagSag", Sandbag.part({ sag: 0.1 })],
] as const)
  test(`traces ${name} through its published alias to the coupling`, () => {
    const detached = changeAssembly(part, "drawn", (body) => {
      assert.ok(body.rig);
      return { ...body, rig: { ...body.rig, couplings: [] } };
    });
    const controls = (root: IAutoMoviePart) =>
      unread(name, root).filter((item) => item.kind === "control");
    assert.deepEqual(controls(detached), [{
      kind: "control", name, segments: ["root", "part", "uses", "drawn", "part", "controls", name],
    }]);
    assert.deepEqual(controls(part), []);
  });

test("a walkway reads run only through the course of its treads", () => {
  const walkway = Walkway.part();
  const fixed = changeAssembly(walkway, "drawn", (body) =>
    changeAssembly(body, "carrier", (carrier) =>
      changeUse(carrier, "treads", (use) => {
        assert.ok(use.course && "travels" in use.course);
        const { travels, ...course } = use.course;
        assert.ok(travels);
        return { ...use, course };
      })));
  const runs = (part: IAutoMoviePart) => unread("walkway", part).filter(({ name }) => name === "run");
  assert.deepEqual(runs(fixed), [{
    kind: "control", name: "run",
    segments: ["root", "part", "uses", "drawn", "part", "uses", "carrier", "part", "controls", "run"],
  }]);
  assert.deepEqual(runs(walkway), []);
});

test("the comb count is read by its limit even with a measured mass", () => {
  const comb = Comb.part({ teeth: 9, kg: 0.04 });
  const count = comb.groups?.find((row) => row.count.name === "teeth")?.count;
  assert.ok(count);
  assert.equal(count.value, 9);
  assert.equal(count.least, 1);
  const expanded = AutoMovieGeometryModel.expandPartGroups(comb, (error) => assert.fail(error.reason));
  assert.ok(expanded.uses.teeth && expanded.sites?.face);
  assert.deepEqual(unread("comb", expanded), []);

  // A separate draw on the carrier must consume its own count. The group's
  // identically named raw count cannot make this otherwise unused size live.
  const checked = changeUse(comb, comb.base, (use) => ({
    ...use,
    draw: {
      family: "comb",
      units: { teeth: "" },
      fixed: { teeth: count.value },
      limits: {
        teeth: {
          minimum: count.least, maximum: count.most ?? null, whole: true,
          required: true, unit: "", source: count.reason,
        },
      },
    },
  }));
  assert.deepEqual(unread("comb", checked), []);
  const unchecked = changeUse(checked, checked.base, (use) => {
    assert.ok(use.draw?.limits?.teeth);
    return { ...use, draw: { ...use.draw, limits: {} } };
  });
  assert.deepEqual(unread("comb", unchecked), [{
    kind: "size", name: "teeth", segments: ["root", "part", "uses", comb.base, "draw", "fixed", "teeth"],
  }]);
  assert.deepEqual(unread("comb", comb), []);
});

test("a car binds the measurements of the equipment it carries", () => {
  const examples: readonly Car.IPartParams[] = [
    {},
    { kind: "pickup", cockpit: { transmission: "manual", start: "key", parkingBrake: "lever" } },
    { kind: "van", cockpit: { transmission: "automatic", start: "key", parkingBrake: "button" } },
    {
      kind: "own", body: { rows: 2, rear: "room", slidingDoor: false },
      cockpit: { transmission: "automatic", start: "button", parkingBrake: "lever" },
    },
  ];
  for (const params of examples) {
    const { kind = "sedan", cockpit } = params;
    const part = Car.part(params);
    const bindings = part.uses.drawn?.bindings;
    assert.ok(bindings);
    const check = (present: boolean, ...names: Car.Dimension[]) => {
      for (const name of names) assert.equal(Object.hasOwn(bindings, name), present, kind + " " + name);
    };
    check(kind !== "van", "floorHeight", "rearWindowTravel");
    check(kind === "van", "sideStep", "sideDoorWidth", "sideDoorHeight");
    check(kind === "van" || kind === "own", "cargoFloor", "loadLength");
    check(kind === "pickup", "bedDepth", "bedFloor", "bedWidth", "bedLength");
    check(kind === "sedan", "bootSwing", "rearWheelhouse", "rearDoorAxle", "rearSeatPillar");
    check(kind === "sedan" || kind === "pickup", "rearDoorCut");
    check(kind === "pickup" || kind === "own", "rowPitch");
    check(cockpit !== undefined, "hornPress", "gearSwing", "latchPull");
    check(cockpit?.parkingBrake === "lever", "parkingSwing");
    check(cockpit?.parkingBrake === "button" || cockpit?.start === "button", "buttonPress");
    assert.deepEqual(unread(kind, part).filter(({ kind }) => kind === "size"), [], kind);
  }
});

test("a stated unused car size and a detached wheel check each give one finding", () => {
  const unchecked = changeUse(Car.part(), "drawn", (use) => {
    assert.ok(use.draw?.constraints);
    return { ...use, draw: { ...use.draw, constraints: use.draw.constraints.slice(1) } };
  });
  for (const [name, part] of [
    ["buttonPress", Car.part({ buttonPress: 0.003 })],
    ["frontWheelhouse", unchecked],
  ] as const) {
    assert.deepEqual(unread(name, part).filter(({ kind }) => kind === "size"), [{
      kind: "size", name, segments: ["root", "part", "uses", "drawn", "bindings", name],
    }]);
  }
});

test("an author can still find a measurement stated for an absent fitting", () => {
  const blade = { kind: "rowboat", bladeWidth: 0.12 } as const;
  const deck = { walkwayLength: 3.5 };
  for (const [name, bare, stated, fitted] of [
    ["bladeWidth", Boat.part({ kind: "rowboat", oars: "none" }),
      Boat.part({ ...blade, oars: "none" }), Boat.part(blade)],
    ["walkwayLength", Spacecraft.part({ walkway: false }),
      Spacecraft.part({ ...deck, walkway: false }), Spacecraft.part(deck)],
  ] as const) {
    assert.deepEqual(unread(name, bare), []);
    assert.deepEqual(unread(name, stated), [{
      kind: "size", name, segments: ["root", "part", "uses", "drawn", "bindings", name],
    }]);
    assert.deepEqual(unread(name, fitted), []);
  }
});

test("building variants report only the stated sizes of absent fittings and motion", () => {
  const rail = { railHeight: 0.9, railDiameter: 0.04 };
  const plate = { panelPlate: 0.006, panelMargin: 0.02 };
  const panel = { floors: 3, lowest: 0.9, pitch: 0.1, button: 0.03, travel: 0.003 };
  const lever = { hardwareHeight: 1, grip: 0.12, projection: 0.06, latchTurn: 60 };
  const deadbolt = {
    rise: 0.14, cylinderDiameter: 0.032, cylinderProjection: 0.012, thumbturnLength: 0.045, turn: 90,
  };
  const arm = { reach: 0.416, arm: 0.032 };
  const sash = { handleHeight: 1.1, swing: 85 };
  for (const [id, bare, stated, fitted, names] of [
    ["stairs", Stairs.part({ rail: "none" }), Stairs.part({ rail: "none", ...rail }),
      Stairs.part({ rail: "left", ...rail }), ["railHeight", "railDiameter"]],
    ["ramp", Ramp.part({ rail: "none" }), Ramp.part({ rail: "none", ...rail }),
      Ramp.part({ rail: "both", ...rail }), ["railHeight", "railDiameter"]],
    ["elevator", Elevator.part(), Elevator.part(plate), Elevator.part({ panel, ...plate }),
      ["panelPlate", "panelMargin"]],
    ["plate", Door.part({ hardware: "plate" }), Door.part({ hardware: "plate", ...lever }),
      Door.part({ hardware: "lever", ...lever }), ["hardwareHeight", "grip", "projection", "latchTurn"]],
    ["sliding-door", Door.part({ kind: "sliding" }), Door.part({ kind: "sliding", swing: 90, deadbolt }),
      Door.part({ kind: "hinged", swing: 90, deadbolt }), [
        "swing", "deadboltRise", "deadboltCylinderDiameter", "deadboltCylinderProjection",
        "deadboltThumbturnLength", "deadboltTurn",
      ]],
    ["speed-gate", Gate.part({ kind: "speedGate" }), Gate.part({ kind: "speedGate", ...arm }),
      Gate.part({ kind: "turnstile", ...arm }), ["reach", "arm"]],
    ["turnstile", Gate.part({ kind: "turnstile" }), Gate.part({ kind: "turnstile", wing: 0.025 }),
      Gate.part({ kind: "speedGate", wing: 0.025 }), ["wing"]],
    ["hung", Window.part({ kind: "hung", sillHeight: 0.9 }),
      Window.part({ kind: "hung", sillHeight: 0.9, ...sash }),
      Window.part({ kind: "casement", sillHeight: 0.9, ...sash }), ["handleHeight", "swing"]],
    ["casement", Window.part({ kind: "casement" }), Window.part({ kind: "casement", travel: 0.3 }),
      Window.part({ kind: "sliding", travel: 0.3 }), ["travel"]],
  ] as const) {
    assert.deepEqual(unread(id, bare), [], id);
    assert.deepEqual(unread(id, stated), names.map((name) => ({
      kind: "size", name, segments: ["root", "part", "uses", "drawn", "bindings", name],
    })), id);
    assert.deepEqual(stated.uses.drawn?.part, bare.uses.drawn?.part, id);
    assert.deepEqual(unread(id, fitted), [], id);
  }
});

test("checks templates and standalone builders with their own public inputs", () => {
  const reports: string[] = [];
  const read = (id: string, part: IAutoMoviePart | IAutoMoviePartUse) => {
    for (const { kind, name, segments } of unread(id, part))
      reports.push(`${id} ${kind} ${name} at ${segments.join(".")}`);
  };
  for (const [id, part] of Object.entries(additionalPartConsumers())) read(id, part);
  const { value: cards } = Cards.deckOfCards(AutoMovieCompiler.collection, { cards: 2 });
  assert.equal(cards.length, 2);
  for (const card of cards) read(card.id, card.root);
  assert.deepEqual(reports, []);
});

test("reports unread declarations once per public part choice across the catalogue", () => {
  const include = (module: string) =>
    module.startsWith("models/") && !module.startsWith("models/garment/") && !module.startsWith("models/core/");
  const subjects = collectCommittedPartFamilies(include);
  const attachments = subjects.filter(({ key }) => key.endsWith("#AutoMovieArchetypeWeaponLoop.part"));
  for (const axis of ["section", "strapAt"])
    assert.ok(attachments.some(({ choice }) => choice?.includes(axis + "=")), axis);
  assert.ok(attachments.every(({ choice }) => !choice?.includes("sizes=")));
  const covered = new Set<string>();
  const reports = new Map<string, string[]>();
  for (const { key, choice = "default", build } of subjects) {
    covered.add(key);
    const id = key.slice(key.indexOf("#") + 1);
    for (const { name, kind, segments } of unread(`${id} [${choice}]`, build())) {
      const label = `${id} ${kind} ${name} at ${segments.join(".")}`;
      const choices = reports.get(label) ?? [];
      choices.push(choice);
      reports.set(label, choices);
    }
  }
  const { inventory } = readArchetypeMigration();
  const missing = inventory
    .filter((row) => include(row.module) && row.method === "part" && row.classification !== "retired")
    .map((row) => `${row.module}#${row.exportName}.part`)
    .filter((key) => !covered.has(key));
  assert.deepEqual(missing, []);
  assert.ok(covered.size > 0);
  // Keep every affected choice in the failure, even when they share one declaration.
  assert.deepEqual(Array.from(reports, ([label, choices]) => `${label} [${choices.join(", ")}]`), []);
});
