import type { IAutoMoviePartSpace } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { saloonSpace } from "../test/part-model/saloonSpace";
import { assemblePartModel } from "./assemblePartModel";
import { resolvePartSpace } from "./resolvePartSpace";

/** The spaces side by side, 12 m from each other along `+X`, as `r0`, `r1` and so on. */
function row(spaces: readonly IAutoMoviePartSpace[]): IAutoMoviePartSpace {
  return {
    type: "space",
    id: "row",
    places: [],
    children: spaces.map((space, i) => ({
      name: `r${i}`,
      frame: { xyz: [12 * i, 0, 0], xyzw: [0, 0, 0, 1] },
      space,
    })),
  };
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} against ${expected}`);
}

describe("resolvePartSpace", () => {
  it("rejects ambiguous copy identities and missing mounts without dropping siblings", () => {
    const base = saloonSpace("one").places[0]!;
    const frame = base.frame;
    const copies = [{ key: "a", frame }, { key: "a", frame }, { key: "b" }, { key: "", frame }, { key: "c", frame }];
    const result = resolvePartSpace({ space: {
      type: "space", id: "store",
      places: [{ ...base, use: { ...base.use, copies } }],
      children: [{ name: "crate", frame, space: {
        type: "space", id: "store2", places: [{ ...base, name: "c" }],
      } }],
    } });
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.value.occurrences.map(({ path }) => path), [["crate", "a"], ["crate", "c"]]);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [
      ["duplicate", "places", 0, "use", "copies", 1, "key"],
      ["missing", "places", 0, "use", "copies", 2, "frame"],
      ["range", "places", 0, "use", "copies", 3, "key"],
      ["duplicate", "children", 0, "space", "places", 0, "name"],
    ]);
  });

  it("binds reordered copies independently before placing each in a rotated frame", () => {
    const base = saloonSpace("plan").places[0]!;
    for (const order of [["left", "right"], ["right", "left"], ["left", "right"]]) {
      const space: IAutoMoviePartSpace = {
        type: "space", id: "room", places: [{
          name: "aisle", frame: { xyz: [3, 0, 0], xyzw: [0, 1, 0, 0] },
          use: { ...base.use, seed: 19, values: { a: 2, b: 5 }, copies: order.map((key) => ({
            key, frame: { xyz: [key === "left" ? 1 : -1, 0, 0], xyzw: [0, 0, 0, 1] },
            ...(key === "left" && { seed: 0, detail: "high" as const, values: { b: 3 } }),
          })) },
        }],
      };
      const found: string[] = [];
      const result = resolvePartSpace({
        space,
        resolveCopy: (internal, path) => {
          assert.deepEqual(internal, [path.join("/")]);
          found.push(path.join("/"));
          return null;
        },
        assembleUse: (use, path) => {
          const left = path[1] === "left";
          assert.equal(use.copies, undefined);
          assert.equal(use.seed, left ? 0 : 19);
          assert.equal(use.detail, left ? "high" : undefined);
          assert.deepEqual(use.values, { a: 2, b: left ? 3 : 5 });
          return undefined;
        },
      });
      assert.ok(result.success);
      assert.deepEqual(found, order.map((name) => "aisle/" + name));
      assert.equal(result.value.staticParts.length, 2);
      assert.deepEqual(result.value.occurrences.map((item) => item.worldFrame.translation.x),
        order.map((key) => key === "left" ? 2 : 4));
    }
  });

  it("places keyed copies within nested spaces and replaces only a literal path", () => {
    const base = saloonSpace("one").places[0]!;
    const totals = [];
    for (const n of [8, 16, 8, 0]) {
      const copies = Array.from({ length: n }, (_, i) => ({
        key: "b/" + i, frame: { ...base.frame, xyz: [i, 0, 0] as [number, number, number], xyzw: [0, 0, 0, 1] as [number, number, number, number] },
      }));
      const room: IAutoMoviePartSpace = {
        type: "space", id: "room", places: [{ ...base, use: { ...base.use, copies } }],
      };
      const taken = ["r1", "crate", "b/2"];
      const observed: string[] = [];
      const made = resolvePartSpace({
        space: row([room, room]), replacedPaths: [taken],
        assembleUse: (_root, path) => {
          observed.push(JSON.stringify(path));
          return undefined;
        },
      });
      assert.ok(made.value);
      totals.push([made.value.occurrences.length, observed.length, made.value.replacedPaths.length]);
      if (made.value.occurrences.length !== 2 * n) continue;
      assert.ok(made.success);
      for (const [i, item] of made.value.occurrences.entries()) {
        const expected = ["r" + Math.floor(i / n), "crate", "b/" + i % n];
        assert.deepEqual(item.path, expected);
        assert.equal(observed[i], JSON.stringify(expected));
        assert.equal(item.worldFrame.translation.x, 1 + 12 * Math.floor(i / n) + i % n);
        assert.equal(item.replaced, i === n + 2);
        assert.equal(item.activeStatic, !item.replaced);
      }
    }
    assert.deepEqual(totals, [[16, 16, 1], [32, 32, 1], [16, 16, 1], [0, 0, 0]]);
  });

  it("scopes unstated leaf looks to each placement while leaving child names alone", () => {
    const leaf = {
      type: "leaf", ports: {},
      element: { shape: { type: "box", width: 1, height: 1, depth: 1 }, weight: { type: "measured", kg: 1 }, material: "wood" },
    } as const;
    const assembly = { type: "assembly", base: "root", uses: { root: { part: leaf } }, joins: {} } as const;
    for (const part of [leaf, assembly]) {
      const root = { part };
      const source = AutoMovieGeometryModel.assemblePart({ id: "root", root });
      assert.ok(source.success);
      assert.equal(source.warnings?.length, 2);
      for (const id of ["side/root", "end"]) {
        const result: ReturnType<typeof assemblePartModel> | undefined =
          AutoMovieGeometryModel.scopePartResult(source, id);
        assert.deepEqual(result, AutoMovieGeometryModel.assemblePart({ id, root }));
        assert.ok(result?.success);
        assert.equal(result.value.scene.parts[0]!.geometry, source.value.scene.parts[0]!.geometry);
        if (part.type === "assembly") assert.equal(result.value.solids, source.value.solids);
        else {
          assert.deepEqual(Object.keys(result.value.solids), [id]);
          assert.equal(result.value.solids[id]![0]!.transform, source.value.solids.root![0]!.transform);
        }
      }
      assert.deepEqual(source.warnings?.map(({ value }) => value), ["root", "root"]);
    }
    const refused = AutoMovieGeometryModel.assemblePart({
      id: "root", root: { part: { type: "reference", target: "part-model", id: "missing" } },
    });
    assert.ok(!refused.success);
    assert.equal(AutoMovieGeometryModel.scopePartResult(refused, "end"), undefined);
  });

  it("rekeys each form and its contact when a patterned leaf changes root", () => {
    const root = { part: {
      type: "leaf", ports: {},
      element: {
        shape: {
          type: "pattern", element: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
          rule: { type: "lattice", step: { x: 1, y: 0, z: 0 }, row: { x: 0, y: 1, z: 0 },
            fill: { rows: 1, columns: 3 } },
        },
        weight: { type: "measured", kg: 2 }, roughness: 0.5, color: "#808080",
      },
      sites: { top: {
        frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        surface: { type: "span", length: 0.2 },
      } },
    } } as const;
    const source = AutoMovieGeometryModel.assemblePart({ id: "root", root });
    assert.ok(source.success);
    assert.equal(source.value.model.parts.length, 3);
    const reference = AutoMovieGeometryModel.assemblePart({
      id: "root", root: { part: { type: "reference", target: "part-model", id: "root" } },
      resolveCompiled: () => source.value,
    });
    assert.ok(reference.success);
    assert.deepEqual(reference.value.features, source.value.features);
    assert.equal(source.value.contacts.length, 1);
    const id = "inside/row";
    assert.deepEqual(AutoMovieGeometryModel.scopePartResult(source, id),
      AutoMovieGeometryModel.assemblePart({ id, root }));
  });

  it("scopes a settled installation like a fresh assembly while sharing its shapes", () => {
    const root = saloonSpace("plan").openings![0]!.use;
    const original = AutoMovieGeometryModel.assemblePart({ id: "original", root });
    assert.ok(original.success);
    for (const count of [4, 8]) {
      for (let i = 0; i < count; ++i) {
        const id = `r${i}/wing/ground/saloon`;
        const scoped: IAutoMovieGeometryPartCompiled = AutoMovieGeometryModel.scopePartAssembly(original.value, id);
        assert.equal(scoped.solids, original.value.solids);
        assert.equal(scoped.scene.parts, original.value.scene.parts);
        assert.deepEqual(scoped, AutoMovieGeometryModel.assemblePart({ id, root }).value);
      }
    }
    assert.equal(original.value.id, "original");
  });

  it("passes the distinct space segments to both readers when a name contains a slash", () => {
    const crate = saloonSpace("room").places[0]!;
    const made = assemblePartModel({ id: "crate", root: crate.use });
    assert.ok(made.success);
    const use: typeof crate.use = { part: {
      type: "assembly", base: "base", joins: {},
      uses: {
        base: crate.use,
        item: {
          part: { type: "reference", target: "part-model", id: "crate" },
          copies: [{ key: "one", frame: crate.frame }],
        },
      },
    } };
    const copies: string[][] = [];
    const references: string[][] = [];
    const result = resolvePartSpace({
      space: {
        type: "space", id: "pair", places: [{ ...crate, name: "a/b", use }],
        children: [{ name: "a", frame: crate.frame, space: {
          type: "space", id: "inside", places: [{ ...crate, name: "b", use }],
        } }],
      },
      resolveCopy: (_, path) => {
        copies.push([...path]);
        return null;
      },
      resolveCompiled: (_, __, path) => {
        references.push([...path]);
        return made.value;
      },
    });
    assert.ok(result.success);
    assert.deepEqual(copies, [["a/b"], ["a", "b"]]);
    assert.deepEqual(references, copies);
  });

  it("defers mass only on request across repeated and distinct space placements", () => {
    const counts = [8, 16].map((n) => {
      const crate = saloonSpace("plan").places[0]!;
      const space: IAutoMoviePartSpace = {
        type: "space", id: "room",
        places: Array.from({ length: n }, (_, i) => ({
          ...crate, name: String(i),
          use: i % 2 ? crate.use : { ...crate.use },
        })),
      };
      const full = resolvePartSpace({ space });
      const pending = resolvePartSpace({ space, mass: "omit" });
      assert.ok(full.success && pending.success);
      assert.deepEqual(pending.value.staticParts, full.value.staticParts);
      let rows = 0;
      for (const [i, occurrence] of pending.value.occurrences.entries()) {
        const expected: IAutoMovieGeometryPartCompiled = full.value.occurrences[i]!.compiled;
        assert.equal(expected.masses[String(i)], 2);
        rows += Object.keys(occurrence.compiled.moments).length;
        assert.deepEqual(AutoMovieGeometryModel.finishPartMass(occurrence.compiled), expected);
      }
      assert.equal(pending.value.occurrences.length, n);
      return rows;
    });
    assert.deepEqual(counts, [0, 0]);
  });

  it("takes settled assemblies at their own paths across replacement edits", () => {
    const space = row([saloonSpace("plan"), saloonSpace("plan")]);
    const kept = new Map<string, ReturnType<typeof assemblePartModel>>();
    let reads = 0;
    const input = {
      space,
      assembleUse(root: IAutoMoviePartSpace["places"][number]["use"], path: readonly string[]) {
        const id = path.join("/");
        let result = kept.get(id);
        if (!result) {
          result = assemblePartModel({ id, root });
          kept.set(id, result);
          ++reads;
        }
        return result;
      },
    };
    const first = resolvePartSpace(input);
    assert.ok(first.success);
    const count = first.value.occurrences.length + first.value.openings.length;
    assert.equal(reads, count);
    for (const n of [4, 8]) {
      for (let i = 0; i < n; ++i) {
        const replacedPaths: readonly (readonly string[])[] = [first.value.openings[i % 2]!.path];
        assert.deepEqual(resolvePartSpace({ ...input, replacedPaths }),
          resolvePartSpace({ space, replacedPaths }));
      }
      assert.equal(reads, count);
    }
  });

  it("assembles a repeated installation once without sharing provenance or replacement paths", () => {
    const plan = { ...saloonSpace("plan"), places: [] };
    const builds = (count: number): number => {
      let reads = 0;
      const spaces = Array.from({ length: count }, () => plan);
      const input = { space: row(spaces), replacedPaths: [["r0", ...plan.openings![0]!.path]] };
      const result = resolvePartSpace({
        ...input,
        formsOf: (request) => {
          ++reads;
          return AutoMovieGeometryModel.buildForms(request);
        },
      });
      assert.ok(result.success);
      const independent = Array.from({ length: count }, () => ({ ...saloonSpace("plan"), places: [] }));
      assert.deepEqual(result, resolvePartSpace({ ...input, space: row(independent) }));
      assert.equal(new Set(result.value.openings.map(({ compiled }) => compiled.id)).size, count);
      return reads;
    };
    const once = builds(1);
    assert.ok(once > 0);
    assert.equal(builds(4), once);
    assert.equal(builds(8), once);
  });

  it("gives every copy of a space its walls with the installed cut, in the world", () => {
    const plan = saloonSpace("plan", {
      opening: { fill: { type: "void", width: 3, height: 1 } },
    });
    const { success, value } = resolvePartSpace({ space: row([plan, plan]) });
    assert.ok(success);
    assert.deepEqual(value.layouts.map(({ path }) => path), [["r0"], ["r1"]]);
    assert.equal(new Set(value.layouts.map(({ layout }) => layout.id)).size, 2);
    for (const [i, { layout }] of value.layouts.entries()) {
      near(layout.frame!.position.x, 12 * i);
      const [wing] = layout.entries;
      assert.ok(wing?.type === "place" && wing.content.type === "building");
      assert.deepEqual(
        wing.content.levels[0]!.openings![0]!.outline!.map(({ x, y }) => [x, y]),
        plan.openings![0]!.cut,
      );
      near(value.openings[i]!.worldFrame.translation.x, 12 * i + 4);
      near(value.openings[i]!.worldFrame.translation.z, 2);
    }
  });

  it("lays a declared space out once for all of its copies", () => {
    let reads: number = 0;
    const counted = (): IAutoMoviePartSpace => {
      const plan = saloonSpace("plan");
      const [wing] = plan.layout!.entries;
      assert.ok(wing?.type === "place" && wing.content.type === "building");
      const { levels } = wing.content;
      Object.defineProperty(wing.content, "levels", {
        enumerable: true,
        get: () => (++reads, levels),
      });
      return plan;
    };
    const cost = (spaces: readonly IAutoMoviePartSpace[]): number => {
      reads = 0;
      const { success, value } = resolvePartSpace({ space: row(spaces) });
      assert.ok(success);
      assert.equal(value.openings.length, spaces.length);
      return reads;
    };
    const plan = counted();
    const once: number = cost([plan]);
    assert.ok(once > 0);
    assert.equal(cost([plan, plan]), once);
    assert.equal(cost([plan, plan, plan, plan]), once);
    // Two declarations are two layouts, so the count does see the work.
    assert.equal(cost([counted(), counted()]), 2 * once);
  });

  it("leaves out an opening whose installation does not fit, and keeps the rest", () => {
    const told = (space: IAutoMoviePartSpace) => {
      const { success, value, errors } = {
        errors: [],
        ...resolvePartSpace({ space }),
      };
      assert.ok(!success && value);
      assert.equal(value.occurrences.length, 1);
      assert.equal(value.openings.length, 0);
      return errors.map(({ kind, segments }) => [kind, segments.join("/")]);
    };
    const at = (field: string): string => `openings/0/${field}`;
    assert.deepEqual(told(saloonSpace("a", { fills: { mount: "none" } })), [
      ["reference", at("mount")],
    ]);
    assert.deepEqual(told(saloonSpace("a", { fills: { passage: "none" } })), [
      ["reference", at("passage")],
    ]);
    assert.deepEqual(
      told(saloonSpace("a", { fills: { controls: ["left", "left", "none"] } })),
      [
        ["duplicate", at("controls/1")],
        ["reference", at("controls/2")],
      ],
    );
    assert.deepEqual(
      told(saloonSpace("a", { fills: { cut: [[0, 0], [1, 0], [2, 0]] } })),
      [["range", at("cut")]],
    );
    const { layout, ...bare } = saloonSpace("a");
    assert.ok(layout);
    assert.deepEqual(told(bare), [["reference", at("path")]]);
  });

  it("reports a space inside a layout at its source while preserving the cut and placements", () => {
    const original = saloonSpace("pub");
    const nested = { ...original, layout: { ...original.layout!, space: original } };
    const result = resolvePartSpace({ space: row([nested]) });
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [
      ["unsupported", "children", 0, "space", "layout", "space"],
    ]);
    assert.equal(result.value.layouts[0]!.layout.space, undefined);
    assert.equal(result.value.openings.length, 1);
    assert.equal(result.value.occurrences.length, 1);
  });

  it("tells of a second statement for one opening and of a space within itself", () => {
    const plan = saloonSpace("plan");
    const twice = resolvePartSpace({
      space: { ...plan, openings: [...plan.openings!, ...plan.openings!] },
    });
    assert.ok(!twice.success);
    assert.deepEqual(twice.errors.map(({ kind }) => kind), ["duplicate"]);
    assert.equal(twice.value!.openings.length, 1);

    const children: IAutoMoviePartSpace.IChild[] = [];
    const loop: IAutoMoviePartSpace = { ...plan, children };
    children.push({ name: "in", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, space: loop });
    const looped = resolvePartSpace({ space: loop });
    assert.ok(!looped.success);
    assert.deepEqual(looped.errors.map(({ kind }) => kind), ["cycle"]);
    assert.equal(looped.value!.occurrences.length, 1);
  });

  it("gives back only the replacements that name something of the space", () => {
    const { success, value } = resolvePartSpace({
      space: saloonSpace("plan"),
      replacedPaths: [["nowhere"], ["wing", "ground", "saloon"]],
    });
    assert.ok(success);
    assert.deepEqual(value.replacedPaths, [["wing", "ground", "saloon"]]);
    assert.equal(value.staticParts.length, 1);
  });

  it("Retain repeated space leaves scoped failures fittings and support reads", () => {
    const crate = saloonSpace("plan").places[0]!;
    const brokenLeaf: IAutoMoviePartSpace["places"][number]["use"] = {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.4, height: 0.4, depth: 0.4 },
          weight: { type: "measured", kg: -1 },
          color: "#808080",
          roughness: 0.5,
        },
        ports: {},
      },
    };
    for (const copies of [4, 8]) {
      let leafBuilds: number = 0;
      const room: IAutoMoviePartSpace = {
        type: "space",
        id: `room-${copies}`,
        places: [
          { name: "crate", frame: crate.frame, use: crate.use },
          { name: "broken", frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] }, use: brokenLeaf },
        ],
      };
      const parent: IAutoMoviePartSpace = {
        type: "space",
        id: `row-${copies}`,
        places: [],
        children: Array.from({ length: copies }, (_, i) => ({
          name: `c${i}`,
          frame: { xyz: [i * 3, 0, 0], xyzw: [0, 0, 0, 1] },
          space: room,
        })),
      };
      const baseline = resolvePartSpace({ space: parent });
      const tracked = resolvePartSpace({
        space: parent,
        formsOf: (request) => {
          ++leafBuilds;
          return AutoMovieGeometryModel.buildForms(request);
        },
      });
      assert.equal(tracked.success, baseline.success);
      assert.ok(!tracked.success && !baseline.success && tracked.value && baseline.value);
      assert.equal(tracked.value.occurrences.length, copies * 2);
      assert.deepEqual(
        tracked.value.occurrences.map((o) => o.path),
        baseline.value.occurrences.map((o) => o.path),
      );
      assert.equal(tracked.errors.length, copies);
      assert.deepEqual(
        tracked.errors.map((e) => [e.kind, e.segments.join("/")]),
        baseline.errors.map((e) => [e.kind, e.segments.join("/")]),
      );
      // One distinct shape for crate and one for broken across all copies (<= 2 builds, not 2 * copies).
      assert.ok(leafBuilds <= 2, `expected <= 2 leaf form builds across ${copies} copies, got ${leafBuilds}`);
    }
  });

  it("rebases cached leaf material warnings per occurrence across repeated spaces", () => {
    const makeBox = (): IAutoMoviePartSpace["places"][number]["use"] => ({
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
          weight: { type: "measured", kg: 2 },
          material: "wood",
        },
        ports: {},
      },
    });
    for (const count of [2, 4]) {
      const sharedUses = Array.from({ length: count }, () => makeBox());
      const sharedPlan: IAutoMoviePartSpace = {
        type: "space",
        id: `plan-${count}`,
        places: sharedUses.map((use, i) => ({
          name: `box${i}`,
          frame: { xyz: [i, 0, 0], xyzw: [0, 0, 0, 1] },
          use,
        })),
      };
      // Independent uncached baseline with distinct leaf objects per room.
      const distinctRooms = [0, 1].map((roomIdx): IAutoMoviePartSpace => ({
        type: "space",
        id: `plan-${count}-${roomIdx}`,
        places: Array.from({ length: count }, (_, i) => ({
          name: `box${i}`,
          frame: { xyz: [i, 0, 0], xyzw: [0, 0, 0, 1] },
          use: makeBox(),
        })),
      }));
      let formBuilds: number = 0;
      const reused = resolvePartSpace({
        space: row([sharedPlan, sharedPlan]),
        formsOf: (request) => {
          ++formBuilds;
          return AutoMovieGeometryModel.buildForms(request);
        },
      });
      const uncached = resolvePartSpace({ space: row(distinctRooms) });
      assert.ok(reused.success && uncached.success);
      // Forms build once per distinct leaf (count), not once per room copy (2 * count).
      assert.equal(formBuilds, count);
      // Warnings must match fresh uncached assembly verbatim, including per-occurrence r0/box* and r1/box* ids.
      assert.deepEqual(reused.warnings, uncached.warnings);
      const r1Warnings = (reused.warnings ?? []).filter(
        (w) => w.segments[0] === "children" && w.segments[1] === 1,
      );
      assert.equal(r1Warnings.length, 2 * count);
      for (const w of r1Warnings) {
        assert.match(String(w.value), /^r1\/box\d+$/);
        assert.match(w.reason, /of r1\/box\d+\./);
      }
    }
    // Failed leaf with unstated look warnings must also rebase warnings per room while reusing forms.
    const brokenNoLook = (): IAutoMoviePartSpace["places"][number]["use"] => ({
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
          weight: { type: "measured", kg: -1 },
          material: "wood",
        },
        ports: {},
      },
    });
    const sharedBroken = brokenNoLook();
    const sharedBrokenRoom: IAutoMoviePartSpace = {
      type: "space",
      id: "broken-room",
      places: [{ name: "bad", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, use: sharedBroken }],
    };
    const distinctBrokenRooms = [0, 1].map((idx): IAutoMoviePartSpace => ({
      type: "space",
      id: `broken-room-${idx}`,
      places: [{ name: "bad", frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, use: brokenNoLook() }],
    }));
    let brokenBuilds: number = 0;
    const reusedBroken = resolvePartSpace({
      space: row([sharedBrokenRoom, sharedBrokenRoom]),
      formsOf: (request) => {
        ++brokenBuilds;
        return AutoMovieGeometryModel.buildForms(request);
      },
    });
    const uncachedBroken = resolvePartSpace({ space: row(distinctBrokenRooms) });
    assert.ok(!reusedBroken.success && !uncachedBroken.success);
    assert.equal(brokenBuilds, 1);
    assert.deepEqual(reusedBroken.errors, uncachedBroken.errors);
    assert.deepEqual(reusedBroken.warnings, uncachedBroken.warnings);
  });
});
