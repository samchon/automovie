import assert from "node:assert/strict";

import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieHumanInput, IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import { humanMaterialSite } from "./humanMaterialSite";
import { materialSiteInput } from "./materialSiteInput";
import { materialSiteMesh } from "./materialSiteMesh";

type Observation = IAutoMovieHumanInput.IObservation;

/** A rectangular row of four knuckles on one side only, in millimetres. */
function hand(): Observation[] {
  const wrist: Observation = {
    posture: "T", frame: "forward-up-left-mm", source: "synthetic",
    joint: "rightHand", radius: 18, wristRadius: 20,
    center: { x: 100, y: 1200, z: -600 },
  };
  const roots: Observation[] = (["Index", "Middle", "Ring", "Little"] as const).map(
    (name, i) => ({
      posture: "T", frame: wrist.frame, source: wrist.source,
      joint: `right${name}Proximal`, radius: 9,
      center: { x: 130 - 20 * i, y: 1200, z: -700 },
    }),
  );
  return [wrist, ...roots];
}

test("one hand supplies distinct local palm, back and grip frames without drives", () => {
  const observations = hand();
  const input = materialSiteInput("palmRight", observations);
  assert.deepEqual(materialSiteInput("gripRight", [...observations, {
    ...observations[0]!, joint: "leftHand",
  }]), input);
  const mesh = materialSiteMesh(input);
  assert.ok(mesh.success);
  const palm = humanMaterialSite("palmRight", mesh);
  const grip = humanMaterialSite("gripRight", mesh);
  const back = humanMaterialSite("handBackRight", mesh);
  assert.ok(palm.success && grip.success && back.success);
  assert.equal(palm.value.bone, "rightHand");
  assert.ok(Math.abs(palm.value.point.x + 0.05) < 1e-12);
  assert.ok(Math.abs(grip.value.point.x + 0.1) < 1e-12);
  assert.ok(grip.value.point.y < -0.025);
  assert.ok(palm.value.point.y < 0 && back.value.point.y > 0);
  assert.ok(palm.value.normal.y < 0 && palm.value.forward.x < 0);
  assert.ok(!materialSiteMesh(materialSiteInput("palmRight", [
    { ...observations[0]!, wristRadius: 0 }, ...observations.slice(1),
  ])).success);
  assert.ok(!materialSiteMesh(materialSiteInput("palmRight", [
    { ...observations[0]!, source: " " }, ...observations.slice(1),
  ])).success);
  for (const frame of [palm.value, back.value, grip.value]) {
    assert.ok(Math.abs(AutoMovieGeometryVector3.length(frame.forward) - 1) < 1e-12);
    assert.ok(Math.abs(AutoMovieGeometryVector3.dot(frame.forward, frame.normal)) < 1e-12);
  }
  assert.ok(!materialSiteMesh(materialSiteInput("palmLeft", observations)).success);
  assert.ok(!materialSiteMesh(materialSiteInput("palmRight", observations.slice(0, -1))).success);
  assert.ok(!materialSiteMesh(materialSiteInput("palmRight", [...observations, observations[0]!])).success);
});

test("a supporting palm clears the fixed thumb root on either side", () => {
  for (const side of ["left", "right"] as const) {
    const sign = side === "left" ? 1 : -1;
    const rows = hand().map((item): Observation => ({
      ...item, joint: item.joint.replace("right", side) as Observation["joint"],
      center: { ...item.center, z: sign * Math.abs(item.center.z) },
    }));
    const site = side === "left" ? "palmBearingLeft" : "palmBearingRight";
    assert.ok(!materialSiteMesh(materialSiteInput(site, rows)).success);
    rows.push({
      ...rows[0]!, joint: `${side}ThumbMetacarpal`, radius: 10,
      center: { x: 130, y: 1188, z: sign * 620 },
    });
    const mesh = materialSiteMesh(materialSiteInput(site, rows));
    assert.ok(mesh.success && "mesh" in mesh.value && mesh.value.thumb);
    const palm = humanMaterialSite(site, mesh);
    assert.ok(palm.success);
    const { point, normal, forward } = palm.value;
    const { origin, thumb, mesh: { positions } } = mesh.value;
    const contact = AutoMovieGeometryVector3.add(origin, point);
    assert.ok(Math.abs(AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(thumb.centre, contact), normal) + thumb.radius) < 1e-12);
    assert.ok(normal.y < 0 && forward.x * sign > 0);
    assert.ok(Math.abs(AutoMovieGeometryVector3.dot(forward, normal)) < 1e-12);
    for (let i = 0; i < positions.length; i += 3) {
      const p = { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! };
      assert.ok(AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(p, contact), normal) <= 1e-12);
    }
  }
});

test("the fist advances from the middle knuckle by its measured radius", (): void => {
  const rows = hand();
  for (const radius of [9, 11]) {
    rows[2] = { ...rows[2]!, radius };
    const fist = humanMaterialSite("fistRight", materialSiteMesh(materialSiteInput("fistRight", rows)));
    assert.ok(fist.success);
    const knuckle = { x: -0.1, y: 0, z: 0.01 };
    const normal = AutoMovieGeometryVector3.scale(knuckle, 1 / AutoMovieGeometryVector3.length(knuckle));
    assert.ok(AutoMovieGeometryVector3.distance(fist.value.point, AutoMovieGeometryVector3.addScaled(knuckle, normal, radius / 1000)) < 1e-12);
    assert.ok(AutoMovieGeometryVector3.distance(fist.value.normal, normal) < 1e-12);
    assert.equal(fist.value.forward.y, -1);
  }
});

test("a pitched grip exits at the measured knuckle cap on either hand", (): void => {
  for (const sign of [-1, 1]) {
    for (const pitch of [1, 3, 7, 10, 12, 17, 20, 25]) {
      const rows: Observation[] = hand().map((item: Observation, index: number): Observation => ({
        ...item,
        joint: sign < 0 ? item.joint : item.joint.replace("right", "left") as Observation["joint"],
        center: {
          x: item.center.x + (index ? 8 : 0),
          y: index ? 1200 - pitch : 1200,
          z: -sign * (item.center.z - (index === 2 ? 3.75 : 0)),
        },
      }));
      const site = sign < 0 ? "gripRight" : "gripLeft";
      const hit = humanMaterialSite(site, materialSiteMesh(materialSiteInput(site, rows)));
      assert.ok(hit.success, JSON.stringify({ sign, pitch, hit }));
      // The middle knuckle sets the tilted end plane. Moving down from the middle
      // knuckle immediately leaves the inclined polygon through its cap.
      assert.ok(AutoMovieGeometryVector3.distance(hit.value.point, { x: sign * 0.10375, y: -pitch / 1000 - 0.025, z: 0.018 }) < 1e-12);
    }
  }
});

test("each selected joint is read once even for a duplicate knuckle", (): void => {
  for (const duplicate of [false, true]) {
    const input = materialSiteInput("gripRight", hand());
    let reads: number = 0;
    const rows: Observation[] = [...input.observations];
    if (duplicate) rows.push(rows[1]!);
    const observations: Observation[] = rows.map((row: Observation): Observation => ({
      ...row,
      get joint(): Observation["joint"] {
        ++reads;
        return row.joint;
      },
    }));
    let probes: number = 0;
    const names: string[] = [];
    for (const [i, name] of input.names.entries())
      Object.defineProperty(names, i, {
        get(): string {
          ++probes;
          return name;
        },
      });
    assert.equal(materialSiteMesh({ ...input, names, observations }).success, !duplicate);
    assert.equal(reads, rows.length);
    // At most 1+2+3+4+5 searches and five ordered validations for
    // a complete hand. A duplicate index knuckle stops validation early.
    assert.ok(probes <= 20);
  }
});

test("independent hands retain their own reach and calipers across survey frames", () => {
  const left: Observation[] = (["leftHand", "leftIndexProximal", "leftMiddleProximal",
    "leftRingProximal", "leftLittleProximal"] as const).map((joint, i) => ({
    joint, source: "synthetic", posture: "T", frame: "left-up-forward-m",
    center: { x: i ? 0.72 : 0.6, y: 1.2, z: i ? 0.15 - 0.02 * i : 0.1 },
    radius: i ? 0.009 : 0.024, ...(i ? {} : { wristRadius: 0.026 }),
  }));
  const paired = [...hand(), ...left];
  const a = humanMaterialSite("palmLeft", materialSiteMesh(materialSiteInput("palmLeft", paired)));
  const b = humanMaterialSite("palmRight", materialSiteMesh(materialSiteInput("palmRight", paired)));
  assert.ok(a.success && b.success);
  assert.ok(Math.abs(a.value.point.x - 0.06) < 1e-12);
  assert.ok(Math.abs(b.value.point.x + 0.05) < 1e-12);
  assert.ok(a.value.point.y < b.value.point.y);
  const unknown = { ...left[0]!, frame: "forward-up-right-mm" as Observation["frame"] };
  assert.ok(!materialSiteMesh(materialSiteInput("palmLeft", [unknown, ...left.slice(1)])).success);
});

test("pad and tip require the selected distal measurement only", () => {
  const distal: Observation = {
    posture: "T", frame: "left-up-forward-m", source: "synthetic",
    joint: "leftIndexDistal", radius: 0.008,
    center: { x: 0.7, y: 1.3, z: 0.15 },
  };
  assert.ok(!materialSiteMesh(materialSiteInput("indexPadLeft", [distal])).success);
  const mesh = materialSiteMesh(materialSiteInput("indexPadLeft", [
    { ...distal, toward: { x: 0.73, y: 1.3, z: 0.15 } },
  ]));
  const pad = humanMaterialSite("indexPadLeft", mesh);
  const tip = humanMaterialSite("indexTipLeft", mesh);
  assert.ok(pad.success && tip.success);
  assert.equal(pad.value.bone, distal.joint);
  assert.ok(Math.abs(pad.value.point.x - 0.015) < 1e-12);
  assert.ok(pad.value.point.y < 0);
  assert.ok(tip.value.point.x > pad.value.point.x);
  assert.equal(tip.value.normal.x, 1);
});

test("a head site uses the measured vault ratio with only neck and jaw beside it", () => {
  const base = { posture: "T", frame: "left-up-forward-m", source: "synthetic" } as const;
  const head: Observation = {
    ...base, joint: "head", radius: 0.09,
    center: { x: 0, y: 1.5, z: 0 }, toward: { x: 0, y: 1.7, z: 0 },
  };
  const jaw: Observation = {
    ...base, joint: "jaw", radius: 0.04,
    center: { x: 0, y: 1.5, z: 0 }, toward: { x: 0, y: 1.44, z: 0.08 },
  };
  const neck: Observation = { ...base, joint: "neck", radius: 0.05, center: { x: 0, y: 1.4, z: 0 } };
  for (const section of [undefined, { breadth: 0.16, depth: 0.19 }]) {
    const site = materialSiteMesh(materialSiteInput("templeLeft", [
      section ? { ...head, section } : head, neck, jaw,
    ]));
    assert.ok(site.success && "mesh" in site.value);
    const p = site.value.mesh.positions;
    const across: number[] = [];
    const forward: number[] = [];
    for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i + 1]! - 1.57) < 1e-12) {
      across.push(p[i]!);
      forward.push(p[i + 2]!);
    }
    const width = Math.max(...across) - Math.min(...across);
    const depth = Math.max(...forward) - Math.min(...forward);
    assert.ok(Math.abs(width / depth - (section ? 16 / 19 : 0.77)) < 1e-12);
  }
});

test("sternum uses the anterior chest exit in the carrier frame with mixed survey units", () => {
  const base = { posture: "T", frame: "left-up-forward-m", source: "synthetic" } as const;
  const chest: Observation = {
    ...base, joint: "chest", frame: "forward-up-left-mm",
    center: { x: 0, y: 1210, z: 0 }, radius: 120,
    section: { breadth: 300, depth: 200, height: 1230 },
  };
  const rest: Observation[] = [
    { ...base, joint: "neck", center: { x: 0, y: 1.42, z: -0.06 }, radius: 0.05 },
    { ...base, joint: "head", center: { x: 0, y: 1.52, z: 0 }, radius: 0.087 },
    { ...base, joint: "leftUpperArm", center: { x: 0.19, y: 1.37, z: 0 }, radius: 0.05 },
    { ...base, joint: "rightUpperArm", center: { x: -0.19, y: 1.37, z: 0 }, radius: 0.05 },
  ];
  const read = (rows: Observation[]) =>
    humanMaterialSite("sternum", materialSiteMesh(materialSiteInput("sternum", rows)));
  const result = read([...rest, chest]);
  assert.ok(result.success);
  const { bone, point, normal, forward } = result.value;
  assert.equal(bone, "chest");
  // Midway to the neck at y=1.315. The anterior edge joins depths 0.10
  // and 0.06 (0.12 squared / 0.24) at heights 1.23 and 1.37.
  assert.ok(Math.abs(point.y - 0.105) < 1e-12);
  assert.ok(Math.abs(point.z - (0.10 - 0.04 * 0.085 / 0.14)) < 1e-12);
  assert.ok(normal.z > 0 && forward.y > 0);
  assert.ok(Math.abs(AutoMovieGeometryVector3.dot(normal, forward)) < 1e-12);
  assert.ok(!read([chest, ...rest.slice(1)]).success);
  assert.ok(!read([chest, ...rest, chest]).success);
  assert.ok(!read([{ ...chest, posture: "bind" }, ...rest]).success);
  const { section, ...bare } = chest;
  assert.ok(section && !read([bare, ...rest]).success);
});

test("the abdomen and lower back share a measured lumbar socket", (): void => {
  const base = { posture: "T", frame: "left-up-forward-m", source: "synthetic" } as const;
  const rows: Observation[] = [
    { ...base, joint: "spine", center: { x: 0, y: 1.08, z: 0 }, radius: 0.1,
      section: { depth: 0.18, breadth: 0.24, height: 1.09 } },
    { ...base, joint: "chest", center: { x: 0, y: 1.21, z: 0 }, radius: 0.12,
      section: { depth: 0.20, breadth: 0.30, height: 1.23 } },
    { ...base, joint: "leftUpperArm", center: { x: 0.19, y: 1.37, z: 0 }, radius: 0.05 },
    { ...base, joint: "rightUpperArm", center: { x: -0.19, y: 1.37, z: 0 }, radius: 0.05 },
  ];
  const input = materialSiteInput("abdomen", rows);
  assert.deepEqual(input, materialSiteInput("lowerBack", rows));
  const mesh = materialSiteMesh(input);
  for (const site of ["abdomen", "lowerBack"] as const) {
    const result = humanMaterialSite(site, mesh);
    assert.ok(result.success);
    const { bone, point, normal, forward } = result.value;
    assert.equal(bone, "spine");
    assert.ok(Math.abs(point.y - 0.4 * 0.13) < 1e-12);
    assert.ok(point.z * (site === "abdomen" ? 1 : -1) > 0 && point.z * normal.z > 0);
    assert.ok(Math.abs(AutoMovieGeometryVector3.dot(normal, forward)) < 1e-12);
  }
  assert.ok(!materialSiteMesh(materialSiteInput("abdomen", rows.slice(0, -1))).success);
});

test("the seat follows the lower cap of the observed pelvis in the hips frame", (): void => {
  const hips: Observation = {
    posture: "T", source: "synthetic", frame: "forward-up-left-mm", joint: "hips",
    center: { x: 45, y: 940, z: 15 }, radius: 125,
    section: { breadth: 320, depth: 220, height: 960 },
  };
  const waist: Observation = {
    ...hips, joint: "spine", center: { x: 25, y: 1080, z: 15 }, radius: 100,
    section: { breadth: 240, depth: 180 },
  };
  const left: Observation = {
    posture: "T", source: "synthetic", frame: "left-up-forward-m", joint: "leftUpperLeg",
    center: { x: 0.135, y: 0.91, z: 0.045 }, radius: 0.08,
  };
  const right: Observation = {
    ...left, joint: "rightUpperLeg", frame: "forward-up-left-mm",
    center: { x: 45, y: 910, z: -105 }, radius: 70,
  };
  function read(...rows: Observation[]): ReturnType<typeof humanMaterialSite> {
    return humanMaterialSite("seat", materialSiteMesh(materialSiteInput("seat", rows)));
  }
  const seat: ReturnType<typeof read> = read(right, hips, left, waist);
  assert.ok(seat.success);
  const { bone, point, normal, forward } = seat.value;
  assert.equal(bone, "hips");
  // The support plane is at 870 mm, below the pivot and the hip caliper.
  // Allow binary64 roundoff in metres and unit directions.
  assert.ok(AutoMovieGeometryVector3.distance(point, { x: 0, y: -0.07, z: 0 }) < 1e-12);
  assert.ok(AutoMovieGeometryVector3.distance(normal, { x: 0, y: -1, z: 0 }) < 1e-12);
  assert.ok(AutoMovieGeometryVector3.distance(forward, { x: 0, y: 0, z: 1 }) < 1e-12);
  const changed: ReturnType<typeof read> = read(hips, waist, left, { ...right, radius: 95 });
  assert.ok(changed.success && Math.abs(changed.value.point.y + 0.08) < 1e-12);
  assert.ok(!read(hips, waist, left).success);
  assert.ok(!read(hips, waist, left, { ...right, posture: "bind" }).success);
  assert.ok(!read(hips, waist, left, right, right).success);
  assert.ok(!read(hips, waist, { ...left, source: " " }, right).success);
  const { section, ...bare } = hips;
  assert.ok(section && !read(bare, waist, left, right).success);
});

test("the elbow exits the posterior forearm at the shared hinge", (): void => {
  for (const side of ["left", "right"] as const) {
    const sign = side === "left" ? 1 : -1;
    const common = { posture: "T", source: "synthetic", frame: "left-up-forward-m" } as const;
    const rows: Observation[] = [
      { ...common, joint: `${side}UpperArm`, center: { x: 0.2 * sign, y: 1.4, z: 0 }, radius: 0.05 },
      { ...common, joint: `${side}LowerArm`, center: { x: 0.5 * sign, y: 1.4, z: 0 }, radius: sign > 0 ? 0.04 : 0.06 },
      { ...common, joint: `${side}Hand`, center: { x: 0.75 * sign, y: 1.4, z: 0 }, radius: 0.04, wristRadius: 0.03 },
    ];
    const site = side === "left" ? "elbowLeft" : "elbowRight";
    const result = humanMaterialSite(site, materialSiteMesh(materialSiteInput(site, rows)));
    assert.ok(result.success);
    const { bone, point, normal, forward } = result.value;
    assert.equal(bone, `${side}LowerArm`);
    // The shared hinge takes the smaller adjoining radius, to metre roundoff.
    assert.ok(AutoMovieGeometryVector3.distance(point, { x: 0, y: 0, z: sign > 0 ? -0.04 : -0.05 }) < 1e-12);
    assert.ok(normal.z < 0 && forward.x * sign > 0 && Math.abs(AutoMovieGeometryVector3.dot(normal, forward)) < 1e-12);
    const forearm = materialSiteMesh(materialSiteInput(site, rows));
    for (const [station, share] of [
      [side === "left" ? "wristLeft" : "wristRight", 0.95],
      [side === "left" ? "forearmLeft" : "forearmRight", 0.5],
    ] as const) {
      assert.deepEqual(materialSiteInput(station, rows), materialSiteInput(site, rows));
      const hit = humanMaterialSite(station, forearm);
      assert.ok(hit.success);
      assert.equal(hit.value.bone, bone);
      assert.ok(Math.abs(hit.value.point.x - sign * share * 0.25) < 1e-12);
      assert.ok(hit.value.point.y > 0 && hit.value.normal.y > 0);
      assert.ok(Math.abs(AutoMovieGeometryVector3.dot(hit.value.forward, hit.value.normal)) < 1e-12);
    }
    assert.ok(!materialSiteMesh(materialSiteInput(site, rows.slice(1))).success);
    assert.ok(!materialSiteMesh(materialSiteInput(site, rows.slice(0, -1))).success);
  }
});

test("the knee exits the anterior shank at its hinge using both adjoining radii", (): void => {
  const rows: Observation[] = [];
  for (const side of ["left", "right"] as const) {
    const x = side === "left" ? 0.12 : -0.12;
    const common = { posture: "T", source: "synthetic", frame: "left-up-forward-m" } as const;
    rows.push(
      { ...common, joint: `${side}UpperLeg`, center: { x, y: 0.9, z: 0 }, radius: 0.08 },
      { ...common, joint: `${side}LowerLeg`, center: { x, y: 0.5, z: 0 }, radius: side === "left" ? 0.04 : 0.05 },
      { ...common, joint: `${side}Foot`, center: { x, y: 0.1, z: 0 }, radius: 0.03 },
    );
    const site = side === "left" ? "kneeLeft" : "kneeRight";
    const result = humanMaterialSite(site, materialSiteMesh(materialSiteInput(site, rows)));
    assert.ok(result.success);
    const { bone, point, normal, forward } = result.value;
    assert.equal(bone, `${side}LowerLeg`);
    assert.ok(AutoMovieGeometryVector3.distance(point, { x: 0, y: 0, z: side === "left" ? 0.04 : 0.05 }) < 1e-12);
    assert.ok(normal.z > 0 && forward.y < 0 && Math.abs(AutoMovieGeometryVector3.dot(normal, forward)) < 1e-12);
    assert.ok(!materialSiteMesh(materialSiteInput(site, rows.slice(0, -1))).success);
  }
  assert.ok(!materialSiteMesh(materialSiteInput("kneeLeft", rows.slice(1))).success);
});

test("each inner thigh uses its own tapered polygon and the outward facet at midspan", (): void => {
  const left: Observation = {
    posture: "T", source: "synthetic", frame: "left-up-forward-m", joint: "leftUpperLeg",
    center: { x: 0.12, y: 0.9, z: 0.02 }, radius: 0.08,
  };
  const knee: Observation = {
    ...left, joint: "leftLowerLeg", frame: "forward-up-left-mm",
    center: { x: 20, y: 500, z: 120 }, radius: 40,
  };
  const right: Observation = {
    ...left, joint: "rightUpperLeg", center: { x: -0.12, y: 0.9, z: 0.02 }, radius: 0.09,
  };
  const other: Observation = {
    ...right, joint: "rightLowerLeg", center: { x: -0.12, y: 0.5, z: 0.02 }, radius: 0.05,
  };
  function read(site: "thighInnerLeft" | "thighInnerRight", ...rows: Observation[]): ReturnType<typeof humanMaterialSite> {
    return humanMaterialSite(site, materialSiteMesh(materialSiteInput(site, rows)));
  }
  const upper = { ...left, radius: 0.085, center: { ...left.center, x: 0.08 } };
  const lower = { ...knee, center: { ...knee.center, z: 80 } };
  const opposite = { ...right, center: { ...right.center, x: -0.08 } };
  const narrow = read("thighInnerLeft", upper, lower, opposite);
  const alone = read("thighInnerLeft", upper, lower);
  assert.ok(narrow.success && alone.success);
  assert.ok(Math.abs(narrow.value.point.x + 0.054) < 1e-9);
  assert.ok(Math.abs(alone.value.point.x + 0.0625) < 1e-9);
  for (const [site, thigh, joint, x] of [
    ["thighInnerLeft", left, knee, -0.06],
    ["thighInnerRight", right, other, 0.07],
  ] as const) {
    const result: ReturnType<typeof read> = read(site, joint, thigh);
    assert.ok(result.success);
    const { bone, point, normal, forward } = result.value;
    assert.equal(bone, thigh.joint);
    const mesh = materialSiteMesh(materialSiteInput(site, [thigh, joint]));
    const side = site === "thighInnerLeft" ? "Left" : "Right";
    for (const name of ["thighOuter", "thighFront", "hip"] as const) {
      const target = `${name}${side}` as const;
      assert.deepEqual(materialSiteInput(target, [thigh, joint]), materialSiteInput(site, [thigh, joint]));
      const hit = humanMaterialSite(target, mesh);
      assert.ok(hit.success);
      const expected = name === "hip" ? { x: -Math.sign(x) * thigh.radius!, y: 0, z: 0 }
        : name === "thighFront" ? { x: 0, y: -0.2, z: Math.abs(x) } : { x: -x, y: -0.2, z: 0 };
      assert.ok(AutoMovieGeometryVector3.distance(hit.value.point, expected) < 1e-12);
      assert.ok(Math.abs(AutoMovieGeometryVector3.dot(hit.value.forward, hit.value.normal)) < 1e-12);
    }
    assert.ok(AutoMovieGeometryVector3.distance(point, { x, y: -0.2, z: 0 }) < 1e-12);
    // Either incident facet contains the medial edge, which narrows by
    // 40 mm over 400 mm. Its outward normal also points toward the knee.
    const edge: IAutoMovieVector3 = { x: x < 0 ? 0.04 : -0.04, y: -0.4, z: 0 };
    assert.ok(normal.x * x > 0 && normal.y < 0 && forward.y < 0);
    assert.ok(Math.abs(AutoMovieGeometryVector3.dot(normal, edge)) < 1e-12);
    assert.ok(Math.abs(AutoMovieGeometryVector3.length(normal) - 1) < 1e-12);
    assert.ok(Math.abs(AutoMovieGeometryVector3.length(forward) - 1) < 1e-12);
    assert.ok(Math.abs(AutoMovieGeometryVector3.dot(normal, forward)) < 1e-12);
  }
  assert.ok(read("thighInnerLeft", left, knee, right, right).success);
  assert.ok(!read("thighInnerRight", left, knee, right).success);
  assert.ok(!read("thighInnerLeft", left, { ...knee, radius: 0 }).success);
  assert.ok(!read("thighInnerRight", right, { ...other, center: right.center }).success);
});
