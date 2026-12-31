import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieMesh, IAutoMovieModelReader, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { test } from "vitest";

import { CHAIN_INPUTS } from "../../executable/cases/internal/CHAIN_INPUTS";
import { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { assertArchetypeDetail } from "../test/archetypes/assertArchetypeDetail";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";
import { assertJointContact } from "../test/archetypes/assertJointContact";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { measureArchetypeJoin } from "../test/archetypes/measureArchetypeJoin";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { posedSkin } from "../test/archetypes/posedSkin";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

/** The trout's visible body: its head, then the skin over the links behind it. */
function prepareFish(detail: "low" | "high"): {
  site: (id: AutoMovieArchetypeFish.Affordance) => IAutoMovieVector3;
  body: (state: IAutoMovieModelReader.IState) => readonly [IAutoMovieMesh, IAutoMovieMesh];
} {
  const { reader, model, site } = prepareArchetype(AutoMovieArchetypeFish.create({
    ...CHAIN_INPUTS.fish, detail,
  }, 13), { tables: ["pose", "mesh"] });
  const flanks = posedSkin(model.parts.find(({ id }) => id === "flanks")!);
  return {
    site,
    body: (state) => {
      const pose = reader.read({ type: "pose", state });
      assert.deepEqual(pose.warnings ?? [], []);
      return [
        requireArchetypeFixture(reader.read({ type: "mesh", state, part: "segment-0" })).mesh,
        flanks(requireArchetypeFixture(pose).parts),
      ];
    },
  };
}

function covers(mesh: IAutoMovieMesh, point: readonly number[]): boolean {
  return AutoMovieGeometryMeshInspectionOperations.createMeshWindingQuery(mesh)(point).inside;
}

for (const detail of ["low", "high"] as const)
  test(`the ${detail} flanks have each stated section at its hinge when the body is straight`, () => {
    const { body, site } = prepareFish(detail);
    const { positions } = body({})[1];
    for (const i of [1, 2, 3, 4, 5] as const) {
      const hinge = site(`segment${i}`);
      const x: number[] = [];
      const y: number[] = [];
      for (let k = 0; k < positions.length; k += 3)
        if (Math.abs(positions[k + 2]! - hinge.z) < 1e-9) {
          x.push(positions[k]!);
          y.push(positions[k + 1]!);
        }
      const { width, depth } = CHAIN_INPUTS.fish.sections[i];
      for (const [half, reached] of [
        [width / 2, Math.max(...x)], [width / 2, -Math.min(...x)],
        [depth / 2, Math.max(...y) - hinge.y], [depth / 2, hinge.y - Math.min(...y)],
      ] as const)
        assert.ok(Math.abs(half - reached) < 1e-9, `segment${i}: ${reached} vs ${half}`);
    }
  });

for (const detail of ["low", "high"] as const)
  test(`the ${detail} fish at rest shows a closed body wherever its links lie`, () => {
    const { body, site } = prepareFish(detail);
    const visible = body({});
    for (const mesh of visible) {
      const { watertight, volume } = AutoMovieGeometryMeshInspectionOperations.inspectMeshTopology(mesh);
      assert.ok(watertight && volume > 0);
    }
    const step = site("segment1").z - site("segment2").z;
    const { sections } = CHAIN_INPUTS.fish;
    for (const i of [1, 2, 3, 4, 5] as const) {
      // Halfway along a link, a tenth of its half width and half depth under its own surface.
      const { x, y, z } = site(`segment${i}`);
      const wide = 0.9 * (sections[i].width + sections[i + 1]!.width) / 4;
      const deep = 0.9 * (sections[i].depth + sections[i + 1]!.depth) / 4;
      for (const [across, up] of [[0, 0], [wide, 0], [-wide, 0], [0, deep], [0, -deep]] as const) {
        const point = [x + across, y + up, z - step / 2];
        assert.ok(visible.some((mesh) => covers(mesh, point)), `segment-${i} is bare at ${point.join(", ")}`);
      }
    }
  });

test("a detailed trout draws its head and a forked tail fin, and keeps its other parts", () => {
  const { base, detailed } = assertDetailSelection(
    (options) => AutoMovieArchetypeFish.create({ ...CHAIN_INPUTS.fish, ...options }, 13),
    "segment-0",
    [{ segment1: [45], leftPectoral: [45] }],
  );
  const changed = detailed.filter((part, i) => !isDeepStrictEqual(part.geometry, base[i]!.geometry));
  assert.deepEqual(changed.map(({ name }) => name), ["segment-0", "caudal-fin"]);
  // At the height of the root the tail ends ahead of its two tips.
  const { geometry } = changed[1]!;
  assert.ok(geometry.type === "mesh");
  const { positions } = geometry.mesh;
  let [fork, tips] = [-Infinity, -Infinity];
  for (let k = 0; k < positions.length; k += 3) {
    tips = Math.max(tips, positions[k]!);
    if (Math.abs(positions[k + 1]!) < 1e-9) fork = Math.max(fork, positions[k]!);
  }
  assert.ok(fork > 0 && fork < 0.75 * tips, `fork at ${fork}, tips at ${tips}`);
});

for (const detail of ["low", "high"] as const)
  test(`the ${detail} flank closes the outside of a bend independently of the fins`, () => {
    const { body, site } = prepareFish(detail);
    // A 45 degree bend opens a sector between the two end planes. A point
    // halfway across the radius and a quarter radius aft lies inside it.
    for (const [i, sign] of [[1, 1], [3, -1]] as const) {
      const hinge = `segment${i}` as const;
      const { x, y, z } = site(hinge);
      const radius = CHAIN_INPUTS.fish.sections[i].width / 2;
      const point = [x + sign * radius / 2, y, z - radius / 4];
      const state = { [hinge]: [sign * 45] };
      assert.ok(body(state).some((mesh) => covers(mesh, point)),`${hinge} exposes the flank at ${point.join(", ")}`);
    }
  });

for (const detail of ["low", "high"] as const)
  test(`the ${detail} flank leaves no notch at a part of the full bend`, () => {
    const { body, site } = prepareFish(detail);
    for (const hinge of [1, 2, 3, 4, 5] as const)
      for (const turn of [-45, -30, -15, 15, 30, 45]) {
        const joint = `segment${hinge}` as const;
        const { x, y, z } = site(joint);
        // Halfway through the turn, a tenth of the half width under the skin.
        const reach = 0.9 * CHAIN_INPUTS.fish.sections[hinge].width / 2;
        const middle = (turn * Math.PI) / 360;
        const point = [x + Math.sign(turn) * reach * Math.cos(middle), y, z - reach * Math.abs(Math.sin(middle))];
        assert.ok(body({ [joint]: [turn] }).some((mesh) => covers(mesh, point)), `${joint} opens at ${turn} degrees`);
      }
  });

for (const detail of ["low", "high"] as const)
  test(`moving joins share a fixed point at every ${detail} fish body hinge`, () => {
    for (const width of [0.8, 1.2]) {
      const sections = CHAIN_INPUTS.fish.sections.map((section) => ({
        ...section, width: section.width * width,
      }));
      const { reader, site } = prepareArchetype(AutoMovieArchetypeFish.create({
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
      const { publication, reader } = prepareArchetype(AutoMovieArchetypeFish.create({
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
    const low = AutoMovieArchetypeFish.create({ ...params, detail: "low" }, seed);
    const high = AutoMovieArchetypeFish.create({ ...params, detail: "high" }, seed);
    assert.deepEqual(low, AutoMovieArchetypeFish.create(params, seed));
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
      const { publication, reader } = prepareArchetype(AutoMovieArchetypeFish.create({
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
