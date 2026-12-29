import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import type {
  IAutoMovieFigureBone,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRingModule,
  IAutoMovieVector3,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanModel } from "../../model/AutoMovieHumanModel";
import { resolveRingModules } from "./resolveRingModules";

type Bone = IAutoMovieFigureBone;
type Ring = IAutoMovieRingModule.IRing;
type Module = IAutoMovieRingModule;

test("Verify polygon ring queries perform no face skin or corrective work", (): void => {
  for (const side of ["left", "right"]) {
    const bones = bindBones();
    const hand = bones.find(({ bone }) => bone === `${side}Hand`)!;
    const saved = structuredClone(bones);
    const first = AutoMovieHumanModel.rings(bones);
    assert.ok(first.success);
    for (const radius of [0.022, 0.025]) {
      hand.wristRadius = radius;
      const result = AutoMovieHumanModel.rings(bones);
      assert.ok(result.success);
      const palm = result.value.modules.find(({ bone }) => bone === hand.bone)!;
      near(palm.rings[1]!.depth, radius);
      near(palm.rings[2]!.centre.x, side === "left" ? 0.75 : -0.75);
    }
    delete hand.wristRadius;
    assert.deepEqual(bones, saved);
    assert.deepEqual(AutoMovieHumanModel.rings(bones), first);
  }
});

test("the polygon contact profile and the drawing allow the same ten millimetres of skin give", () => {
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const link = (id: string): IAutoMovieRigLink => ({
    id, mass: null,
    solids: [{
      id: `${id}/${id}.0`, kind: "sphere", material: "skin", radius: 0.1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation },
    }],
  });
  const joint = (parent: string, child: string, y: number): IAutoMovieRigJoint => ({
    id: child, parent, child, frame: { position: { x: 0, y, z: 0 }, rotation },
    motion: { type: "axes", axes: [] },
  });
  const drawing = AutoMovieHumanModel.rings(bindBones());
  assert.ok(drawing.success);
  // The chest returns into the hips. The tail has no carrier in this profile.
  const contacts = AutoMovieHumanModel.polygonContacts({
    links: ["hips", "head", "chest"].map(link),
    joints: [joint("hips", "head", 1), joint("head", "chest", -0.9)],
  }, ["hips", "chest", "head", "tail"]);
  assert.ok(contacts.success);
  assert.equal(contacts.value.give, drawing.value.give);
  assert.equal(drawing.value.give, 0.01);
  assert.deepEqual(contacts.value.exclusions.map((pair) => [...pair].sort().join("/")).sort(),
    ["chest/head", "chest/hips", "head/hips"]);
});

/**
 * Check the authored trunk, throat, cranial vault and limb section shape.
 */
test("rounds the silhouette from neck to hips and keeps the limb pivots", (): void => {
  const bones: Bone[] = bindBones();
  const modules: readonly IAutoMovieRingModule[] =
    resolveRingModules(bones);
  function rings(name: string): Ring[] {
    return modules.find((module: Module): boolean => module.bone === name)!.rings;
  }

  const neckSections: Ring[] = rings("neck");
  assert.deepEqual(
    resolveRingModules(bones.filter(({ bone }) => bone === "neck" || bone === "head"), "neck"),
    modules.filter(({ bone }) => bone === "neck"),
  );
  assert.equal(neckSections.length, 3);
  // The lower bevel lies inside the chest. The two exterior sections
  // still share the chest boundary and a vertical anterior tangent.
  const neck: Ring[] = neckSections.slice(1);
  const chest: Ring[] = rings("chest");
  near(neck[0]!.centre.z + neck[0]!.depth, neck[1]!.centre.z + neck[1]!.depth);
  assert.ok(neck[0]!.centre.z > -0.02);
  assert.deepEqual(chest.at(-1), neck[0]);
  assert.equal(chest.length, 4);
  near(chest[2]!.centre.y, 1.395);
  assert.ok(chest[2]!.breadth > (chest[1]!.breadth + chest[3]!.breadth) / 2);
  near(chest[2]!.depth, 0.055);

  const skull: Ring[] = rings("head");
  assert.deepEqual(
    resolveRingModules(bones.filter(({ bone }) => ["neck", "head", "jaw"].includes(bone)), "head"),
    modules.filter(({ bone }) => bone === "head"),
  );
  assert.equal(skull.length, 3);
  // The brow lies 35% of the way to the crown 20 mm forward. Its reference ellipse
  // preserves the area of a circle of radius 87 mm at 92% of that half breadth.
  // (0.35 * 20 + 87 / 0.92) mm, in metres.
  near(skull[1]!.centre.z + skull[1]!.depth, 0.10156521739130435);
  assert.ok(skull[1]!.centre.z - skull[1]!.depth < -0.092);
  assert.ok(skull[2]!.depth < skull[1]!.depth);
  assert.deepEqual(modules.find((module: Module): boolean => module.bone === "head")!.pole, { x: 0, y: 1.72, z: 0.02 });
  near(rings("hips")[0]!.breadth, 0.035);
  // Thigh centres lie 0.12 m from the midline with a 0.085 m radius each.
  // The hip ellipse keeps the area of its 0.13 m girth circle.
  near(rings("hips")[0]!.depth, (0.13 * 0.13) / 0.205);
  const deeper: Module[] = resolveRingModules([
    bone("hips", null, [0, 0.96, 0], 0.15),
    ...bones.slice(1),
  ]);
  const deeperCrotch: Ring = deeper.find(
    (module: Module): boolean => module.bone === "hips",
  )!.rings[0]!;
  near(deeperCrotch.breadth, 0.035);
  near(deeperCrotch.depth, 0.085);

  const upper: Ring[] = rings("leftUpperArm");
  assert.deepEqual(
    resolveRingModules(bones.filter(({ bone }) => bone === "leftUpperArm" || bone === "leftLowerArm"),
      "leftUpperArm"),
    modules.filter(({ bone }) => bone === "leftUpperArm"),
  );
  const forearm: Ring[] = rings("leftLowerArm");
  const palm: Ring[] = rings("leftHand");
  assert.equal(upper.length, 4);
  assert.equal(forearm.length, 5);
  assert.equal(palm.length, 3);
  assert.ok(upper[0]!.breadth > upper[1]!.breadth && upper[1]!.breadth > upper[2]!.breadth);
  assert.deepEqual(upper[2]!.centre, forearm[1]!.centre);
  assert.deepEqual(forearm[3]!.centre, palm[1]!.centre);
  // A fifth of the 0.23 m from the elbow at 0.46 m to the wrist.
  near(forearm[2]!.centre.x, 0.506);
  near(forearm[2]!.breadth, 0.04);
  checksHinge(upper[3]!, forearm[0]!, upper[2]!, 0.04);
  checksHinge(forearm[4]!, palm[0]!, forearm[3]!, 0.03);

  const thigh: Ring[] = rings("leftUpperLeg");
  const shin: Ring[] = rings("leftLowerLeg");
  assert.deepEqual(thigh[2]!.centre, shin[1]!.centre);
  near(shin[2]!.centre.y, 0.355475);
  checksHinge(thigh[3]!, shin[0]!, thigh[2]!, 0.055);
  for (const module of modules)
    for (const ring of module.rings)
      assert.equal(ring.points.length, 8, module.bone);
});

// Pitch about each bind pivot in the sagittal plane. The straight walking
// pose pitches the neck by 20 degrees and each trunk joint by 4 degrees.
for (const [name, part, index, z, y, degrees, direction] of [
  ["neck", "neck", 0, -0.06, 1.42, 20, 1],
  ["waist", "hips", -1, 0, 1.08, 4, -1],
  ["chest", "spine", -1, 0, 1.21, 4, -1],
] as const) {
  test(`keeps the bent ${name} end past the adjoining cap plane`, (): void => {
    const modules: Module[] = resolveRingModules(bindBones());
    const ring: Ring = modules
      .find((item: Module): boolean => item.bone === part)!
      .rings.at(index)!;
    const angle: number = (degrees * Math.PI) / 180;
    for (const point of ring.points) {
      const height: number =
        (point.z - z) * AutoMovieGeometryMath.sin(angle) + (point.y - y) * AutoMovieGeometryMath.cos(angle);
      assert.ok(direction * height < 0, `${name} exposes a gap at ${height} m`);
    }
  });
}

test("keeps the trunk's elliptical outline as each joint rounds over", (): void => {
  const modules: Module[] = resolveRingModules(bindBones());
  for (const name of ["hips", "spine"]) {
    const rings: Ring[] = modules.find((item: Module): boolean => item.bone === name)!.rings;
    const joint: Ring = rings.at(-2)!;
    const bevel: Ring = rings.at(-1)!;
    // A section of the joint ellipsoid lies one normalized radius from its centre.
    for (const point of bevel.points)
      near(AutoMovieGeometryMath.hypot(
        (point.z - joint.centre.z) / joint.depth,
        (point.y - joint.centre.y) / joint.depth,
        (point.x - joint.centre.x) / joint.breadth,
      ), 1);
  }
});

test("keeps the untapered lumbar end inside the rib cage and closes the chest below its pivot", (): void => {
  const bones: Bone[] = bindBones();
  // A roomy rib cage accommodates the entire waist through a twist.
  bones[2] = bone("chest", "spine", [0, 1.21, 0], 0.2);
  const modules: Module[] = resolveRingModules(bones);
  const spine: Module = modules.find((item: Module): boolean => item.bone === "spine")!;
  const chest: Module = modules.find((item: Module): boolean => item.bone === "chest")!;
  const [waist, socket]: Ring[] = spine.rings;
  const ribs: Ring = chest.rings[0]!;
  assert.ok(socket && waist);
  // Before the uniform bend clearance the narrower waist continues
  // into the ribs with its sagittal arc meeting their superior pole.
  const scale: number = (socket.centre.y - ribs.centre.y + socket.depth) / ribs.depth;
  near(socket.depth / scale, waist.depth);
  near(socket.breadth / scale, waist.breadth);
  near((socket.centre.y - ribs.centre.y) / scale + waist.depth, ribs.depth);
  const hips: Module = modules.find((item: Module): boolean => item.bone === "hips")!;
  const hipsTopY: number = hips.rings.at(-1)!.centre.y;
  const expectedDrop: number = Math.min(ribs.depth, 0.5 * (ribs.centre.y - hipsTopY));
  assert.ok(chest.basePole);
  assert.ok(chest.basePole.y > hipsTopY, "chest closure must stay strictly above the pelvis bevel");
  near(chest.basePole.y, ribs.centre.y - expectedDrop);
  near(chest.basePole.z, ribs.centre.z);
  near(chest.basePole.x, ribs.centre.x);
});

test("keeps non-adjacent hips and chest closures separated even with deep torso calipers", (): void => {
  const bones: Bone[] = bindBones();
  bones[0]!.section = { breadth: 0.36, depth: 0.28 };
  bones[1]!.section = { breadth: 0.32, depth: 0.26, height: 1.11 };
  bones[2]!.section = { breadth: 0.38, depth: 0.28, height: 1.25 };
  const modules: Module[] = resolveRingModules(bones);
  const hips: Module = modules.find((item: Module): boolean => item.bone === "hips")!;
  const chest: Module = modules.find((item: Module): boolean => item.bone === "chest")!;
  const hipsMaxY: number = Math.max(...hips.rings.flatMap((r) => r.points.map((p) => p.y)));
  const chestMinY: number = Math.min(
    ...chest.rings.flatMap((r) => r.points.map((p) => p.y)),
    chest.basePole?.y ?? Infinity,
  );
  assert.ok(chest.basePole !== undefined);
  assert.ok(
    chestMinY - hipsMaxY > 0.02,
    `Expected > 20 mm neutral clearance between hips and chest, got ${(chestMinY - hipsMaxY) * 1000} mm`,
  );
  // Every vertex of the bounded pelvis bevel still lies on the waist ellipsoid.
  const waist: Ring = hips.rings.at(-2)!;
  const bevel: Ring = hips.rings.at(-1)!;
  for (const point of bevel.points)
    near(AutoMovieGeometryMath.hypot(
      (point.z - waist.centre.z) / waist.depth,
      (point.y - waist.centre.y) / waist.depth,
      (point.x - waist.centre.x) / waist.breadth,
    ), 1);
});

test("keeps proximal left and right thighs separated across the sagittal midline when girth exceeds hip half-span", (): void => {
  const bones: Bone[] = bindBones();
  for (const [name, x] of [["leftUpperLeg", 0.088], ["rightUpperLeg", -0.088]] as const) {
    const idx: number = bones.findIndex((b) => b.bone === name);
    bones[idx] = bone(name, "hips", [x, 0.93, 0], 0.095);
  }
  const modules: Module[] = resolveRingModules(bones);
  const left: Module = modules.find((m) => m.bone === "leftUpperLeg")!;
  const right: Module = modules.find((m) => m.bone === "rightUpperLeg")!;
  const leftMinX: number = Math.min(...left.rings.flatMap((r) => r.points.map((p) => p.x)));
  const rightMaxX: number = Math.max(...right.rings.flatMap((r) => r.points.map((p) => p.x)));
  assert.ok(
    leftMinX > 0.01 && rightMaxX < -0.01,
    `Expected > 20 mm neutral inter-thigh clearance, got leftMinX=${leftMinX}, rightMaxX=${rightMaxX}`,
  );
  // Sagittal depth at the hip retains the measured thigh girth radius.
  near(left.rings[0]!.depth, 0.095);
  near(right.rings[0]!.depth, 0.095);
});

test("fits a half-facet turn exactly in the planar chest octagon", (): void => {
  const modules: Module[] = resolveRingModules(bindBones());
  const spine: Module = modules.find((item: Module): boolean => item.bone === "spine")!;
  const waist: Ring = spine.rings[0]!;
  const socket: Ring = spine.rings[1]!;
  const ribs: Ring = modules.find((item: Module): boolean => item.bone === "chest")!.rings[0]!;
  near(socket.depth / waist.depth, socket.breadth / waist.breadth);
  // Undo only the uniform bend clearance. The independent wall test below
  // requires actual contact at the angular limit on the finished mesh.
  const scale: number = (socket.centre.y - ribs.centre.y + socket.depth) / ribs.depth;
  let furthest: number = -Infinity;
  for (const angle of [-Math.PI / 8, 0, Math.PI / 8]) {
    for (const point of socket.points) {
      const x: number = (point.x * AutoMovieGeometryMath.cos(angle) - point.z * AutoMovieGeometryMath.sin(angle)) / scale;
      const z: number = (point.z * AutoMovieGeometryMath.cos(angle) + point.x * AutoMovieGeometryMath.sin(angle)) / scale;
      for (const [i, a] of ribs.points.entries()) {
        const b: IAutoMovieVector3 = ribs.points[(i + 1) % ribs.points.length]!;
        const dx: number = b.x - a.x;
        const dz: number = b.z - a.z;
        // Clockwise in XZ. The most distant vertex must just touch an edge.
        furthest = Math.max(furthest, (dx * (z - a.z) - dz * (x - a.x)) / AutoMovieGeometryMath.hypot(dx, dz));
      }
    }
  }
  near(furthest, 0);
});

for (const radius of [0.12, 0.2]) {
  test(`fits the lumbar bevel against the sloping chest walls under combined turns, radius ${radius} m`, (): void => {
    const bones: Bone[] = bindBones();
    bones[2] = bone("chest", "spine", [0, 1.21, 0], radius);
    const modules: Module[] = resolveRingModules(bones);
    const spine: Module = modules.find((item: Module): boolean => item.bone === "spine")!;
    const chest: Module = modules.find((item: Module): boolean => item.bone === "chest")!;
    const waist: Ring = spine.rings[0]!;
    const socket: Ring = spine.rings[1]!;
    const ribs: Ring = chest.rings[0]!;
    const shoulders: Ring = chest.rings[1]!;
    near(socket.depth / waist.depth, socket.breadth / waist.breadth);
    assert.ok(socket.centre.y + socket.depth <= ribs.centre.y + ribs.depth);
    // Slice the actual convex wall at each vertex's new height. The
    // horizontal support there interpolates linearly between the two
    // polygons. Each edge of either polygon contributes a wall normal.
    let furthest: number = -Infinity;
    for (const ring of [ribs, shoulders]) {
      for (const [i, a] of ring.points.entries()) {
        const b: IAutoMovieVector3 = ring.points[(i + 1) % ring.points.length]!;
        const nx: number = a.z - b.z;
        const nz: number = b.x - a.x;
        function edge(section: Ring): number {
          return Math.max(...section.points.map((p: IAutoMovieVector3): number => nx * p.x + nz * p.z));
        }
        const lo: number = edge(ribs);
        const hi: number = edge(shoulders);
        for (const point of [...socket.points, ...spine.rings[2]!.points]) {
          for (const twist of [-Math.PI / 8, 0, Math.PI / 8]) {
            const x: number = point.x * AutoMovieGeometryMath.cos(twist) - point.z * AutoMovieGeometryMath.sin(twist);
            const z: number = point.z * AutoMovieGeometryMath.cos(twist) + point.x * AutoMovieGeometryMath.sin(twist);
            const y: number = point.y - ribs.centre.y;
            for (const bend of [-Math.PI / 8, 0, Math.PI / 8]) {
              const forward: number = z * AutoMovieGeometryMath.cos(bend) - y * AutoMovieGeometryMath.sin(bend);
              const height: number = z * AutoMovieGeometryMath.sin(bend) + y * AutoMovieGeometryMath.cos(bend);
              const limit: number = lo + (hi - lo) * height / (shoulders.centre.y - ribs.centre.y);
              furthest = Math.max(furthest, (x * nx + forward * nz - limit) / AutoMovieGeometryMath.hypot(nx, nz));
            }
          }
        }
      }
    }
    // These fixtures both touch the wall at a corner of the angular range.
    near(furthest, 0);
  });
}

test("bounds a staggered knuckle row by its projected finger girths", (): void => {
  const bones: Bone[] = bindBones();
  // The mean is directly along +X from the wrist. The outer knuckles
  // differ in reach by 20 mm and in radius by 4 mm.
  for (const [digit, z, x, radius] of [
    ["Index", 0.036, 0.76, 0.012],
    ["Middle", 0.012, 0.76, 0.011],
    ["Ring", -0.012, 0.75, 0.009],
    ["Little", -0.036, 0.74, 0.008],
  ] as const) {
    const name: string = `left${digit}Proximal`;
    const index: number = bones.findIndex((item: Bone): boolean => item.bone === name);
    bones[index] = bone(name, "leftHand", [x, 1.37, z], radius, [0.82, 1.37, z]);
  }
  const palm: Module = resolveRingModules(bones).find(
    (item: Module): boolean => item.bone === "leftHand",
  )!;
  const row: Ring = palm.rings.at(-1)!;
  const edges: number[] = row.points.map((point: IAutoMovieVector3): number => point.z);
  near(Math.min(...edges), -0.044);
  near(Math.max(...edges), 0.048);
  near(row.centre.x, 0.76);
});

test("carries the forefoot through the foremost roots of a staggered toe row", (): void => {
  const bones: Bone[] = bindBones();
  // Equal lateral offsets put the axis along Z. The hallux starts 20 mm
  // ahead of its neighbour, so a cap through their mean leaves a 10 mm gap.
  bones.push(
    bone("leftToe2Proximal", "leftMidfoot", [0.13, 0.05, 0.14], 0.01, [0.13, 0.05, 0.18]),
  );
  const modules: Module[] = resolveRingModules(bones);
  const foot: Module = modules.find((item: Module): boolean => item.bone === "leftMidfoot")!;
  for (const point of foot.rings.at(-1)!.points) near(point.z, 0.16);
});

test("plants the heel and ball together without lowering the ankle or instep, the heel on its own breadth", (): void => {
  const bones: Bone[] = bindBones();
  bones.push(
    {
      ...bone("leftFoot", "leftLowerLeg", [0.12, 0.09, 0], 0.035),
      heel: [0.11, 0, -0.04],
      heelMiddle: [0.115, 0, -0.04],
      heelBreadth: 0.064,
      ballMiddle: [0.12, 0, 0.16],
      ballBreadth: 0.08,
    },
    bone("leftHalluxDistal", "leftHalluxProximal", [0.11, 0.05, 0.19], 0.01, [0.11, 0.03, 0.22]),
  );
  const modules: Module[] = resolveRingModules(bones);
  const toe: Bone = bones.find((item) => item.bone === "leftHalluxDistal")!;
  const foot: Bone = bones.find((item) => item.bone === "leftFoot")!;
  assert.deepEqual(resolveRingModules([foot, toe], toe.bone),
    modules.filter((item) => item.bone === toe.bone));
  assert.throws(() => resolveRingModules([toe], toe.bone), /heel/);
  assert.throws(() => resolveRingModules([foot, { ...toe, tip: null }], toe.bone), /tip/);
  const rear: Module = modules.find((item: Module): boolean => item.bone === "leftSubtalar")!;
  const front: Module = modules.find((item: Module): boolean => item.bone === "leftMidfoot")!;
  // The heel section stands on the heel's own middle, as broad as the heel,
  // and the forefoot on the ball's middle, as broad as the ball.
  near(rear.rings[0]!.centre.x, 0.115);
  near(rear.rings[0]!.breadth, 0.032);
  const [tread, ball] = front.rings as [Ring, Ring];
  near(ball.centre.x, 0.12);
  near(ball.breadth, 0.04);
  // The section between them lies on the outline from the heel to the ball.
  const share: number = (tread.centre.z + 0.04) / (ball.centre.z + 0.04);
  assert.ok(share > 0 && share < 1);
  near(tread.centre.x, 0.115 + 0.005 * share);
  near(tread.breadth, 0.032 + 0.008 * share);
  // The 30 mm girth radius and 35 mm toe reach define the ball's
  // original half-depth by equal area. The ankle top stays at 125 mm, and
  // every section reaches down to the heel's floor.
  const depth: number = 0.03 * 0.03 / 0.035;
  for (const ring of [...rear.rings, ...front.rings]) {
    const heights: number[] = ring.points.map((point: IAutoMovieVector3): number => point.y);
    near(Math.min(...heights), 0);
    near(Math.max(...heights), ring === rear.rings[0] ? 0.125 : 0.05 + depth);
  }
});

test("reads a new toe's parent once and extends the forefoot to its outer edge", (): void => {
  const bones: Bone[] = bindBones();
  let reads: number = 0;
  function forefoot(): Ring {
    return resolveRingModules(bones).find(
      (module: Module): boolean => module.bone === "leftMidfoot",
    )!.rings[1]!;
  }
  const first: Ring = forefoot();
  bones.push({
    bone: "leftToe2Proximal",
    position: [0.18, 0.05, 0.16],
    radius: 0.012,
    tip: [0.18, 0.05, 0.18],
    get parent(): string {
      ++reads;
      return "leftMidfoot";
    },
  });
  const wider: Ring = forefoot();
  assert.ok(wider.breadth > first.breadth);
  near(wider.centre.x + wider.breadth, 0.192);
  assert.equal(reads, 1);
});

for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
  test(`builds the ${side} palm from only the wrist and four knuckles`, (): void => {
    const bones: Bone[] = bindBones();
    const name: string = `${side}Hand`;
    const hand: Bone = bones.find((item: Bone): boolean => item.bone === name)!;
    hand.wristRadius = 0.022;
    const roots: Bone[] = bones.filter((item: Bone): boolean => item.parent === name);
    const isolated: Bone[] = [
      { ...hand, parent: null },
      ...roots.map((item: Bone): Bone => ({ ...item, parent: null, tip: null })),
    ];
    const palm: Module = compareSelection(bones, isolated, name);
    near(palm.rings[1]!.depth, 0.022);
    near(palm.rings[2]!.centre.x, sign * 0.75);
    assert.throws(
      () => resolveRingModules(isolated.slice(0, -1), name),
      new RegExp(`${side}LittleProximal`),
    );
    delete hand.wristRadius;
    assert.throws(
      () => resolveRingModules(bones, name),
      new RegExp(`Missing wrist radius on ${name}`),
    );
  });

  test(`keeps all five isolated ${side} fingertips on their capsule caps`, (): void => {
    for (const finger of ["Thumb", "Index", "Middle", "Ring", "Little"]) {
      const name: string = `${side}${finger}Distal`;
      const digit: Bone = bone(name, null, [0, 0, 0], 0.008, [sign * 0.03, 0, 0]);
      const module: Module = compareSelection([...bindBones(), digit], [digit], name);
      for (const point of module.rings.at(-1)!.points)
        near(AutoMovieGeometryMath.hypot(point.z, point.y, point.x - sign * 0.022), 0.008);
      for (const span of [0.012, 0.006]) {
        const short = bone(name, null, [0, 0, 0], 0.008, [sign * span, 0, 0]);
        const rings = resolveRingModules([short], name)[0]!.rings;
        assert.equal(rings.length, 3);
        const cap = Math.max(0, span - 0.008);
        near(rings[1]!.depth, Math.sqrt(0.008 * 0.008 - (span / 2 - cap) * (span / 2 - cap)));
        for (const row of rings) for (const point of row.points) {
          const along = sign * point.x;
          const gap = along - Math.max(0, Math.min(cap, along));
          assert.ok(gap * gap + point.y * point.y + point.z * point.z <= 0.008 * 0.008 + 1e-18);
        }
      }
    }
  });
}

test("does not inspect other bones' measurements or hierarchy for a fingertip", (): void => {
  const name: string = "leftIndexDistal";
  const digit: Bone = bone(name, null, [0, 0, 0], 0.008, [0, 0, 0.03]);
  let reads: number = 0;
  const other: Bone = {
    ...digit,
    bone: "rightHand",
    get parent(): null {
      ++reads;
      return null;
    },
    get radius(): number {
      ++reads;
      return 0;
    },
  };
  const result: Module[] = resolveRingModules([other, digit], name);
  near(result[0]!.rings[1]!.centre.z, 0.015);
  assert.equal(reads, 0);
});

test("identifies the missing or degenerate hand measurement", (): void => {
  const name: string = "rightThumbDistal";
  const digit: Bone = bone(name, null, [0, 0, 0], 0.008);
  assert.throws(() => resolveRingModules([], name), /bone: rightThumbDistal/);
  assert.throws(() => resolveRingModules([digit], name), /Missing fingertip on rightThumbDistal/);
  digit.tip = digit.position;
  assert.throws(() => resolveRingModules([digit], name), /rightThumbDistal must differ/);
  digit.radius = 0;
  assert.throws(() => resolveRingModules([digit], name), /positive ring radius on rightThumbDistal/);
  assert.throws(() => resolveRingModules([], "unknown"), /Unsupported ring selection: unknown/);

  const hand: Bone = { ...bone("leftHand", null, [0, 0, 0], 0.03), wristRadius: 0.02 };
  const roots: Bone[] = ["Index", "Middle", "Ring", "Little"].map(
    (finger: string, i: number): Bone =>
      bone(`left${finger}Proximal`, "leftHand", [i + 1, 0, 0], 0.01),
  );
  assert.throws(
    () => resolveRingModules([hand, ...roots], hand.bone),
    /leftHand have no transverse span/,
  );
  hand.wristRadius = 0;
  assert.throws(
    () => resolveRingModules([hand, ...roots], hand.bone),
    /Invalid wrist radius on leftHand/,
  );
});

test("the lumbar carrier needs only the observed abdomen, ribs and shoulder endpoints", (): void => {
  const full: Bone[] = bindBones();
  const names = ["spine", "chest", "leftUpperArm", "rightUpperArm"];
  const isolated = full.filter((item) => names.includes(item.bone));
  full[1]!.section = { depth: 0.18, breadth: 0.24, height: 1.09 };
  assert.throws(() => resolveRingModules(isolated, "spine"), /Missing measured breadth and depth on chest/);
  full[2]!.section = { depth: 0.20, breadth: 0.30, height: 1.23 };
  compareSelection(full, isolated, "spine");
  for (const name of names)
    assert.throws(() => resolveRingModules(isolated.filter((item) => item.bone !== name), "spine"),
      new RegExp("bone: " + name));
});

test("isolates the measured pelvis and preserves the narrower thigh's support plane", (): void => {
  const full: Bone[] = bindBones();
  const hips: Bone = full[0]!;
  const waist: Bone = full[1]!;
  const left: Bone = full.find((item: Bone): boolean => item.bone === "leftUpperLeg")!;
  const right: Bone = full.find((item: Bone): boolean => item.bone === "rightUpperLeg")!;
  const isolated: Bone[] = [hips, waist, left, right];
  left.radius = 0.07;
  hips.section = { breadth: 0.32, depth: 0.22, height: 0.98 };
  assert.throws(() => resolveRingModules(isolated, "hips"), /Missing measured breadth and depth on spine/);
  waist.section = { breadth: 0.24, depth: 0.18 };
  const cap: Ring = compareSelection(full, isolated, "hips").rings[0]!;
  for (const point of cap.points) near(point.y, 0.89);
  near(cap.breadth, 0.05);
  assert.throws(() => resolveRingModules([hips, waist, right], "hips"), /leftUpperLeg/);
  waist.section = { ...waist.section, height: 0.98 };
  assert.throws(() => resolveRingModules(isolated, "hips"), /ordered/);
});

for (const side of ["left", "right"] as const)
  test(`isolates the ${side} thigh down to its own knee bevel`, (): void => {
    const full: Bone[] = bindBones();
    const thigh: Bone = full.find((item: Bone): boolean => item.bone === side + "UpperLeg")!;
    const knee: Bone = full.find((item: Bone): boolean => item.bone === side + "LowerLeg")!;
    const middle: Ring = compareSelection(full, [thigh, knee], thigh.bone).rings[1]!;
    near(middle.centre.y, 0.715);
    near(middle.depth, 0.07);
    assert.throws(() => resolveRingModules([thigh], thigh.bone), /LowerLeg/);
    assert.throws(() => resolveRingModules([thigh, { ...knee, parent: null }], thigh.bone), /its knee/);
    knee.position = thigh.position;
    assert.throws(() => resolveRingModules([thigh, knee], thigh.bone), /must differ/);
  });

for (const side of ["left", "right"] as const)
  test(`the isolated ${side} forearm retains the elbow and wrist bevels`, (): void => {
    const full: Bone[] = bindBones();
    const arm: Bone = full.find((item) => item.bone === side + "UpperArm")!;
    const forearm: Bone = full.find((item) => item.bone === side + "LowerArm")!;
    const hand: Bone = full.find((item) => item.bone === side + "Hand")!;
    hand.wristRadius = 0.025;
    compareSelection(full, [arm, forearm, hand], forearm.bone);
    assert.throws(() => resolveRingModules([forearm, hand], forearm.bone), /UpperArm/);
    assert.throws(() => resolveRingModules([arm, forearm], forearm.bone), /Hand/);
    assert.throws(() => resolveRingModules([arm, forearm, { ...hand, parent: null }], forearm.bone), /wrist/);
  });

test("shares the measured sternum surface without a lower body or head tip", (): void => {
  const full: Bone[] = bindBones();
  const chest: Bone = full.find((item: Bone): boolean => item.bone === "chest")!;
  chest.section = { breadth: 0.30, depth: 0.20, height: 1.23 };
  const names: string[] = ["chest", "neck", "head", "leftUpperArm", "rightUpperArm"];
  const isolated: Bone[] = full
    .filter((item: Bone): boolean => names.includes(item.bone))
    .map((item: Bone): Bone => ({ ...item, parent: null, tip: null }));
  const module: Module = compareSelection(full, isolated, "chest");
  const ribs: Ring = module.rings[0]!;
  near(Math.max(...ribs.points.map((p: IAutoMovieVector3): number => p.z)), 0.10);
  near(Math.max(...ribs.points.map((p: IAutoMovieVector3): number => p.x)), 0.15);
  near(ribs.centre.y, 1.23);
  near(module.basePole!.y, 1.13);
  for (const name of names)
    assert.throws(
      () => resolveRingModules(isolated.filter((item: Bone): boolean => item.bone !== name), "chest"),
      new RegExp(`Missing ring module skeleton bone: ${name}`),
    );
});

test("requires chest calipers even when the complete bind supplies shoulder width", (): void => {
  const bones: Bone[] = bindBones();
  const chest: Bone = bones.find((item: Bone): boolean => item.bone === "chest")!;
  assert.throws(() => resolveRingModules(bones, "chest"), /Missing measured breadth and depth on chest/);
  chest.section = { breadth: 0.30, depth: 0 };
  assert.throws(() => resolveRingModules(bones, "chest"), /Invalid trunk section on chest/);
  chest.section = { breadth: 0.30, depth: 0.20 };
  near(resolveRingModules(bones, "chest")[0]!.rings[0]!.centre.y, 1.21);
});

test("selected shank and foot retain their measured bands without reading unrelated parents", (): void => {
  const full = bindBones();
  const subtalar = full.find((entry) => entry.bone === "leftSubtalar")!;
  subtalar.parent = "leftFoot";
  const foot: Bone = {
    ...bone("leftFoot", "leftLowerLeg", subtalar.position, 0.035),
    heel: [0.11, 0, -0.04], heelMiddle: [0.115, 0, -0.04], heelBreadth: 0.064,
    ballMiddle: [0.12, 0, 0.16], ballBreadth: 0.08,
  };
  full.push(foot, bone("leftHalluxDistal", "leftHalluxProximal", [0.11, 0.05, 0.19], 0.01, [0.11, 0.03, 0.22]));
  for (const digit of [2, 3, 4, 5])
    full.push(bone(`leftToe${digit}Proximal`, "leftMidfoot", [0.11 + digit * 0.01, 0.05, 0.16], 0.01));
  const all = resolveRingModules(full);
  let unrelated = 0;
  let required = 0;
  const selected = full.map((entry): Bone => ({
    ...entry,
    get parent() {
      if (entry.parent === "leftMidfoot") ++required;
      else if (entry.bone !== "leftFoot" && entry.bone !== "leftLowerLeg") ++unrelated;
      return entry.parent;
    },
  }));
  compareSelection(full, selected, "leftLowerLeg");
  assert.equal(required, 0);
  const bands = resolveRingModules(selected, "leftFoot");
  assert.equal(unrelated, 0);
  assert.equal(required, 5);
  assert.deepEqual(bands, all.filter(({ bone }) => bone === "leftSubtalar" || bone === "leftMidfoot"));
  for (const name of ["leftHalluxDistal", "leftToe3Proximal", "leftMidfoot"])
    assert.throws(() => resolveRingModules(full.filter((entry) => entry.bone !== name), "leftFoot"), /Missing/);
  delete foot.heel;
  assert.throws(() => resolveRingModules(full, "leftFoot"), /heel/);
  assert.throws(() => resolveRingModules(full.filter((entry) => entry !== foot), "leftLowerLeg"), /leftFoot/);
});

function compareSelection(full: Bone[], isolated: Bone[], name: string): Module {
  const all: Module[] = resolveRingModules(full);
  const reference: Module = all.find((item: Module): boolean => item.bone === name)!;
  const selected: Module[] = resolveRingModules(isolated, name);
  assert.equal(selected.length, 1);
  const module: Module = selected[0]!;
  assert.equal(module.bone, name);
  assert.equal(module.rings.length, reference.rings.length);
  for (const [i, ring] of module.rings.entries()) {
    const expected: Ring = reference.rings[i]!;
    assert.equal(ring.points.length, expected.points.length);
    for (const [j, point] of ring.points.entries()) {
      const target: IAutoMovieVector3 = expected.points[j]!;
      near(point.z, target.z);
      near(point.y, target.y);
      near(point.x, target.x);
    }
  }
  return module;
}

function bindBones(): Bone[] {
  const bones: Bone[] = [
    bone("hips", null, [0, 0.96, 0], 0.13),
    bone("spine", "hips", [0, 1.08, 0], 0.1),
    bone("chest", "spine", [0, 1.21, 0], 0.12),
    bone("neck", "chest", [0, 1.42, -0.06], 0.05),
    bone("head", "neck", [0, 1.52, 0], 0.087, [0, 1.72, 0.02]),
    bone("jaw", "head", [0, 1.5, 0], 0.01, [0, 1.47, 0.09]),
  ];
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    const arm: string = `${side}UpperArm`;
    const radius: string = `${side}LowerArm`;
    const hand: string = `${side}Hand`;
    const thigh: string = `${side}UpperLeg`;
    const shin: string = `${side}LowerLeg`;
    const ankle: string = `${side}Subtalar`;
    const midfoot: string = `${side}Midfoot`;
    bones.push(
      bone(arm, "chest", [sign * 0.19, 1.37, 0], 0.05),
      bone(radius, arm, [sign * 0.46, 1.37, 0], 0.04),
      bone(hand, radius, [sign * 0.69, 1.37, 0], 0.03),
      bone(thigh, "hips", [sign * 0.12, 0.93, 0], 0.085),
      bone(shin, thigh, [sign * 0.12, 0.5, 0], 0.055),
      bone(ankle, shin, [sign * 0.12, 0.09, 0], 0.035),
      bone(midfoot, ankle, [sign * 0.12, 0.05, 0.095], 0.03),
      bone(`${side}HalluxProximal`, midfoot, [sign * 0.11, 0.05, 0.16], 0.012, [sign * 0.11, 0.05, 0.19]),
      ...["Index", "Middle", "Ring", "Little"].map(
        (digit: string, index: number): Bone =>
          bone(`${side}${digit}Proximal`, hand, [sign * 0.75, 1.37, 0.012 - 0.008 * index], 0.01, [sign * 0.8, 1.37, 0.012 - 0.008 * index]),
      ),
    );
  }
  return bones;
}

/** Opposite bevels lie on the same joint sphere beyond its central planes. */
function checksHinge(distal: Ring, proximal: Ring, joint: Ring, radius: number): void {
  const origin = joint.centre;
  for (const ring of [distal, proximal]) {
    near(ring.breadth, ring.depth);
    near(ring.breadth, AutoMovieGeometryMath.hypot(ring.centre.z - origin.z, ring.centre.y - origin.y, ring.centre.x - origin.x));
    for (const point of ring.points)
      near(AutoMovieGeometryMath.hypot(point.z - origin.z, point.y - origin.y, point.x - origin.x), radius);
  }
  assert.ok(
    (distal.centre.z - origin.z) * (proximal.centre.z - origin.z) +
      (distal.centre.y - origin.y) * (proximal.centre.y - origin.y) +
      (distal.centre.x - origin.x) * (proximal.centre.x - origin.x) < 0,
  );
}

/** Compare exact analytic geometry within binary64 roundoff. */
function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} versus ${expected}`);
}

/** A synthetic bind segment in metres. */
function bone(
  id: string,
  parent: string | null,
  position: readonly [number, number, number],
  radius: number,
  tip: readonly [number, number, number] | null = null,
): Bone {
  return { bone: id, parent, position, radius, tip };
}
