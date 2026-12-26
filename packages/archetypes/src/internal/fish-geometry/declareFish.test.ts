import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { CHAIN_INPUTS } from "../../executable/cases/internal/CHAIN_INPUTS";
import { AutoMovieArchetypeFish as Fish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { assertArchetypeDetail } from "../test/archetypes/assertArchetypeDetail";
import { assertJointContact } from "../test/archetypes/assertJointContact";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { measureArchetypeJoin } from "../test/archetypes/measureArchetypeJoin";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

for (const detail of ["low", "high"] as const)
  test(`the ${detail} flank stays within the straight body's surface at rest`, () => {
    const { reader, model } = prepareArchetype(Fish.create({
      ...CHAIN_INPUTS.fish, detail,
    }, 13), { tables: ["mesh"] });
    const read = (part: string) => {
      const result = reader.read({ type: "mesh", part, state: {} });
      assert.deepEqual(result.warnings ?? [], []);
      return requireArchetypeFixture(result).mesh;
    };
    const links = model.parts.filter(({ id }) => id.startsWith("segment-"))
      .map(({ id }) => AutoMovieGeometryMeshInspectionOperations.createMeshWindingQuery(read(id)));
    const skin = model.parts.filter(({ id }) => !id.startsWith("segment-") && !id.endsWith("-fin"));
    assert.ok(skin.length);
    for (const { id } of skin) {
      const { positions } = read(id);
      for (let i = 0; i < positions.length; i += 3) {
        const point = [positions[i]!, positions[i + 1]!, positions[i + 2]!];
        assert.ok(links.some((contains) => {
          const { surface, inside } = contains(point);
          return surface || inside;
        }), `${id} projects through the straight flank at ${point.join(", ")}`);
      }
    }
  });

for (const detail of ["low", "high"] as const)
  test(`the ${detail} flank closes the outside of a bend independently of the fins`, () => {
    const { reader, model, site } = prepareArchetype(Fish.create({
      ...CHAIN_INPUTS.fish, detail,
    }, 13), { tables: ["pose", "mesh"] });
    const body = model.parts.filter(({ id }) => !id.endsWith("-fin"));
    // A 45 degree bend opens a sector between the two end planes. A point
    // halfway across the radius and a quarter radius aft lies inside it.
    for (const [i, sign] of [[1, 1], [3, -1]] as const) {
      const hinge = `segment${i}` as const;
      const { x, y, z } = site(hinge);
      const radius = CHAIN_INPUTS.fish.sections[i].width / 2;
      const point = [x + sign * radius / 2, y, z - radius / 4];
      const state = { [hinge]: [sign * 45] };
      const covered = body.some(({ id }) => {
        const result = reader.read({ type: "mesh", state, part: id });
        assert.deepEqual(result.warnings ?? [], []);
        const { mesh } = requireArchetypeFixture(result);
        return AutoMovieGeometryMeshInspectionOperations.createMeshWindingQuery(mesh)(point).inside;
      });
      assert.ok(covered, `${hinge} exposes the flank at ${point.join(", ")}`);
    }
  });

for (const detail of ["low", "high"] as const)
  test(`moving joins share a fixed point at every ${detail} fish body hinge`, () => {
    for (const width of [0.8, 1.2]) {
      const sections = CHAIN_INPUTS.fish.sections.map((section) => ({
        ...section, width: section.width * width,
      }));
      const { reader, site } = prepareArchetype(Fish.create({
        ...CHAIN_INPUTS.fish, sections, detail,
      }, 23), { tables: ["pose", "mesh"] });
      for (let i = 1; i < sections.length - 1; i++) {
        const hinge = `segment${i}` as const;
        assertJointContact(reader, hinge, site(hinge), `segment-${i - 1}`, `segment-${i}`);
      }
      for (const side of ["left", "right"] as const) {
        const hinge = `${side}Pectoral` as const;
        assertJointContact(reader, hinge, site(hinge), "segment-0", `${side}-pectoral-fin`);
      }
    }
  });

for (const detail of ["low", "high"] as const)
  test(`the ${detail} fins stay attached when the gills turn away`, () => {
    for (const [widthScale, spread] of [[0.8, 0.06], [1, 0.076], [1.2, 0.09]] as const) {
      const sections = CHAIN_INPUTS.fish.sections.map(({ width, depth }) => ({
        width: width * widthScale, depth,
      }));
      const { publication, reader } = prepareArchetype(Fish.create({
        ...CHAIN_INPUTS.fish, sections, caudalSpread: spread, detail,
      }, 13));
      const measure = measureArchetypeJoin(publication);
      const tail = archetypeExtent(reader, "y", ["caudal-fin"]);
      assert.ok(Math.abs(tail.size - spread) < 1e-10);
      assert.ok(tail.low >= -1e-10, `tail at ${tail.low}`);
      for (const turn of [-45, 0, 45]) {
        const state = { leftPectoral: [turn], rightPectoral: [-turn], segment1: [turn] };
        const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
        for (const [fin, parent] of [
          ["left-pectoral-fin", "segment-0"], ["right-pectoral-fin", "segment-0"],
          ["caudal-fin", "segment-5"], ["dorsal-fin", "segment-2"],
        ] as const) {
          const label = `${fin} at ${turn}, width scale ${widthScale}`;
          const gap = requireArchetypeFixture(reader.read({
            type: "gap", from: [fin], to: [parent], state,
          }));
          assert.ok(gap.metres < 1e-10, `${label}: solid gap ${gap.metres}`);
          const join = measure(pose, fin, parent);
          assert.ok(join.gap < 1e-10, `${label}: surface gap ${join.gap}`);
          assert.ok(archetypeExtent(reader, "y", [fin], state).low >= -1e-10, label);
        }
      }
    }
  });

for (const [peduncle, scale, seed] of [[0.21, 0.8, 3], [0.3, 1.2, 19]] as const)
  test(`the fish profiles meet on each hinge up to the peduncle at ${peduncle} m`, () => {
    const sections = CHAIN_INPUTS.fish.sections.map(({ width, depth }) => ({
      width: width * scale, depth,
    }));
    const params = { ...CHAIN_INPUTS.fish, peduncle, sections };
    const low = Fish.create({ ...params, detail: "low" }, seed);
    const high = Fish.create({ ...params, detail: "high" }, seed);
    assert.deepEqual(low, Fish.create(params, seed));
    const fish = prepareArchetype(high, { tables: [] });
    assertArchetypeDetail(low, high, [-45, 22.5, 45].map((angle) => Object.fromEntries(
      fish.reader.joints.map(({ id }, i) => [id, [i % 2 ? angle : -angle]]),
    )));
    const links = fish.model.parts.filter(({ id }) => id.startsWith("segment-"));
    assert.equal(links.length, sections.length - 1);
    for (const [i, { geometry }] of links.entries()) {
      assert.ok(geometry.type === "mesh");
      const p = geometry.mesh.positions;
      for (const j of [0, 1]) {
        const station: number = j * peduncle / links.length;
        const x: number[] = [];
        const z: number[] = [];
        for (let k: number = 0; k < p.length; k += 3)
          if (Math.abs(p[k + 1]! - station) < 1e-12) {
            x.push(p[k]!);
            z.push(p[k + 2]!);
          }
        for (const halfWidth of [Math.max(...x), -Math.min(...x)])
          assert.ok(Math.abs(2 * halfWidth - sections[i + j]!.width) < 1e-10);
        for (const halfDepth of [Math.max(...z), -Math.min(...z)])
          assert.ok(Math.abs(2 * halfDepth - sections[i + j]!.depth) < 1e-10);
      }
    }
  });

for (const detail of ["low", "high"] as const)
  test(`the ${detail} pectoral blades keep an exposed face on the inside of the bend`, () => {
    const buried: string[] = [];
    let checked = 0;
    for (const scale of [0.8, 1, 1.2]) {
      const sections = CHAIN_INPUTS.fish.sections.map(({ width, depth }) => ({
        width: width * scale, depth,
      }));
      const { publication, reader } = prepareArchetype(Fish.create({
        ...CHAIN_INPUTS.fish, sections, detail,
      }, 13), { tables: ["pose", "mesh"] });
      const measure = measureArchetypeJoin(publication);
      // Raking the leading ray keeps the product of hinge length and
      // blade width, regardless of the body width.
      const { pectoralLength } = CHAIN_INPUTS.fish;
      for (const part of ["left-pectoral-fin", "right-pectoral-fin"]) {
        const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part, state: {} }));
        const { positions, indices } = mesh;
        const forward = positions.filter((_, i) => i % 3 === 2);
        assert.ok(Math.max(...forward) <= 1e-10, `${part} extends ahead of the snout`);
        let twiceArea = 0;
        for (let i = 0; i < (indices?.length ?? positions.length / 3); i += 3) {
          const a = 3 * (indices?.[i] ?? i);
          const b = 3 * (indices?.[i + 1] ?? i + 1);
          const c = 3 * (indices?.[i + 2] ?? i + 2);
          const x = (j: number) => positions[j]! - positions[a]!;
          const z = (j: number) => positions[j + 2]! - positions[a + 2]!;
          // Count only upward faces of the closed blade.
          twiceArea += Math.max(0, z(b) * x(c) - x(b) * z(c));
        }
        assert.ok(Math.abs(twiceArea - pectoralLength * pectoralLength) < 1e-10, part);
      }
      for (const turn of [-45, 0, 45])
        for (const beat of [-45, 0, 45]) {
          const state = { segment1: [turn], leftPectoral: [beat], rightPectoral: [-beat] };
          const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
          for (const side of ["left", "right"]) {
            const fin = `${side}-pectoral-fin`;
            const { inside } = measure(pose, fin, "segment-1");
            const head = measure(pose, fin, "segment-0");
            if (!(inside < 1 && head.inside < 1))
              buried.push(`${side} at turn ${turn}, beat ${beat}, scale ${scale}`);
            ++checked;
          }
        }
    }
    assert.equal(checked, 54);
    assert.deepEqual(buried, []);
  });
