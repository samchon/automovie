import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFrame,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
  IAutoMovieRigSymmetry,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeLocalFrame } from "./AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "./AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "./AutoMovieArchetypePart";

const compiler = new AutoMovieCompiler();
afterAll((): void => {
  compiler.close();
});

const MATTER = { material: "wood", weight: { type: "measured", kg: 1 } } as const;

function direction(
  frame: IAutoMoviePartFrame,
  axis: readonly [number, number, number],
): [number, number, number] {
  const [x, y, z, w] = frame.xyzw;
  const vector = AutoMovieGeometryQuaternion.rotateVector(
    { x, y, z, w },
    { x: axis[0], y: axis[1], z: axis[2] },
  );
  return [vector.x, vector.y, vector.z];
}

function port(product: { readonly ports: Readonly<Record<string, IAutoMoviePartFrame>> | null }, id: string): IAutoMoviePartFrame {
  const frame = product.ports?.[id];
  assert.ok(frame, id);
  return frame;
}

function nearTriple(
  actual: readonly [number, number, number],
  expected: readonly [number, number, number],
  what: string,
): void {
  assert.ok(
    actual.every((value, index) => Math.abs(value - expected[index]!) <= 1e-9),
    `${what}: [${actual.join(", ")}] instead of [${expected.join(", ")}]`,
  );
}

test("local frame turns, facing, aim and quaternion place and orient ports", () => {
  const leaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
      ...MATTER,
    },
    ports: {
      base: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns([0.1, 0.2, 0.3], [{ axis: "y", degrees: 90 }]),
        "base",
      ),
      turned: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "z", degrees: 90 }]),
        "support",
      ),
      faced: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
        "support",
      ),
      target: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0.5, 0, 0], [0, 0, 0, 1]), "support"),
      aimed: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.facing([0.2, 0, 0], AutoMovieArchetypeLocalFrame.aim("target"), [0, 0, 1]),
        "support",
      ),
      rolled: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.quaternion(
          [0.4, 0, 0],
          [0, 0, -Math.SQRT1_2, Math.SQRT1_2],
        ),
        "support",
      ),
    },
  });
  const product = readPartProducts(compiler, leaf);
  assert.deepEqual(product.errors, []);
  nearTriple([port(product, "base").xyz[0], port(product, "base").xyz[1], port(product, "base").xyz[2]], [0.1, 0.2, 0.3], "turns origin");
  nearTriple(direction(port(product, "base"), [1, 0, 0]), [0, 0, -1], "turns +X about +Y");
  nearTriple(direction(port(product, "turned"), [0, 1, 0]), [-1, 0, 0], "turns +Y about +Z");
  nearTriple(direction(port(product, "faced"), [0, 1, 0]), [0, 0, 1], "facing out");
  nearTriple(direction(port(product, "faced"), [1, 0, 0]), [1, 0, 0], "facing along");
  nearTriple(direction(port(product, "aimed"), [0, 1, 0]), [1, 0, 0], "aim at sibling port");
  nearTriple(direction(port(product, "rolled"), [0, 1, 0]), [1, 0, 0], "quaternion +Y");

  const fit: IAutoMoviePartPort["fit"] = {
    spec: "pin",
    radius: 0.01,
    clearance: [0, 0.001],
    role: "pilot",
  };
  const built = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), "support", fit);
  assert.equal(built.accepts, "support");
  assert.deepEqual(built.fit, fit);
  assert.equal(AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [])).accepts, "both");
});

test("local frame keeps symbolic coordinates and turn angles for the compiler", () => {
  const leaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
      ...MATTER,
    },
    ports: {
      symbolic: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns(
          [AutoMovieArchetypeMeasure.quantity("x"), 0, 0],
          [{ axis: "z", degrees: AutoMovieArchetypeMeasure.quantity("angle") }],
        ),
        "base",
      ),
    },
  });
  const draw: IAutoMovieModelDraw = {
    family: "local-frame-symbolic",
    units: { x: "m", angle: "degrees" },
    fixed: { x: 0.25, angle: 30 },
  };
  const product = readPartProducts(compiler, AutoMovieArchetypePart.use(leaf, { draw }));
  assert.deepEqual(product.errors, []);
  const frame = port(product, "symbolic");
  nearTriple([frame.xyz[0], frame.xyz[1], frame.xyz[2]], [0.25, 0, 0], "symbolic origin");
  nearTriple(
    direction(frame, [1, 0, 0]),
    [Math.sqrt(3) / 2, 0.5, 0],
    "symbolic turn angle",
  );
});

test("local frame projections place ports on bounds, farthest point and rays", () => {
  const leaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.4, height: 0.2, depth: 0.6 },
      ...MATTER,
    },
    ports: {
      bounds: {
        ...AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0.05, 0, 0], []), "support"),
        project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "max", y: "center", z: "min" }),
      },
      farthest: {
        ...AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0.1, 0, 0], []), "support"),
        project: AutoMovieArchetypeLocalFrame.projectFarthest([1, 1, 1]),
      },
      enter: {
        ...AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([-1, 0, 0], []), "support"),
        project: AutoMovieArchetypeLocalFrame.projectRay("enter", [1, 0, 0], {
          normalOffset: 0.01,
          offset: [0, 0.05, 0],
        }),
      },
      exit: {
        ...AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), "support"),
        project: AutoMovieArchetypeLocalFrame.projectRay("exit", [1, 0, 0], { normal: true }),
      },
    },
  });
  const product = readPartProducts(compiler, leaf);
  assert.deepEqual(product.errors, []);
  nearTriple([port(product, "bounds").xyz[0], port(product, "bounds").xyz[1], port(product, "bounds").xyz[2]], [0.25, 0, -0.3], "bounds origin");
  nearTriple([port(product, "farthest").xyz[0], port(product, "farthest").xyz[1], port(product, "farthest").xyz[2]], [0.3, 0.1, 0.3], "farthest origin");
  nearTriple([port(product, "enter").xyz[0], port(product, "enter").xyz[1], port(product, "enter").xyz[2]], [-0.21, 0.05, 0], "ray enter with offsets");
  nearTriple(direction(port(product, "enter"), [0, 1, 0]), [0, 1, 0], "ray enter keeps orientation");
  nearTriple([port(product, "exit").xyz[0], port(product, "exit").xyz[1], port(product, "exit").xyz[2]], [0.2, 0, 0], "ray exit origin");
  nearTriple(direction(port(product, "exit"), [0, 1, 0]), [1, 0, 0], "ray exit normal +Y");
  nearTriple(direction(port(product, "exit"), [1, 0, 0]), [0, -1, 0], "ray exit tangent +X");
});

test("local frame projections place ports on arcs, edges and along stations", () => {
  const path = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "path",
        radius: 0.02,
        points: [{ center: { x: 0, y: 0 }, radii: { x: 0.5, y: 0.5 }, from: 0, to: 90 }],
      },
      ...MATTER,
    },
    ports: {
      arc: {
        ...AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), "support"),
        project: AutoMovieArchetypeLocalFrame.projectArc(0, 45),
      },
    },
  });
  const arcProduct = readPartProducts(compiler, path);
  assert.deepEqual(arcProduct.errors, []);
  nearTriple(
    [port(arcProduct, "arc").xyz[0], port(arcProduct, "arc").xyz[1], port(arcProduct, "arc").xyz[2]],
    [Math.SQRT1_2 / 2, Math.SQRT1_2 / 2, 0],
    "arc origin",
  );
  nearTriple(
    direction(port(arcProduct, "arc"), [0, 1, 0]),
    [Math.SQRT1_2, Math.SQRT1_2, 0],
    "arc outward +Y",
  );

  const board = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "extrusion",
        outer: [
          { x: -0.1, y: -0.05 },
          { x: 0.1, y: -0.05 },
          { x: 0.1, y: 0.05 },
          { x: -0.1, y: 0.05 },
        ],
        depth: 0.2,
      },
      ...MATTER,
    },
    ports: {
      edge: {
        ...AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), "support"),
        project: AutoMovieArchetypeLocalFrame.projectEdge(0, 0.5),
      },
    },
  });
  const edgeProduct = readPartProducts(compiler, board);
  assert.deepEqual(edgeProduct.errors, []);
  nearTriple(
    [port(edgeProduct, "edge").xyz[0], port(edgeProduct, "edge").xyz[1], port(edgeProduct, "edge").xyz[2]],
    [0, -0.05, 0],
    "edge origin",
  );
  nearTriple(direction(port(edgeProduct, "edge"), [0, 1, 0]), [0, -1, 0], "edge outward +Y");
  nearTriple(direction(port(edgeProduct, "edge"), [1, 0, 0]), [1, 0, 0], "edge along +X");

  const tube = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [{ y: 0, outer: 0.05 }, { y: 0.2, outer: 0.05 }],
      },
      ...MATTER,
    },
    ports: {
      along: {
        ...AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), "support"),
        project: AutoMovieArchetypeLocalFrame.projectAlong(0.25),
      },
      normal: {
        ...AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), "support"),
        project: AutoMovieArchetypeLocalFrame.projectAlong(0.75, "normal"),
      },
    },
  });
  const tubeProduct = readPartProducts(compiler, tube);
  assert.deepEqual(tubeProduct.errors, []);
  nearTriple(
    [port(tubeProduct, "along").xyz[0], port(tubeProduct, "along").xyz[1], port(tubeProduct, "along").xyz[2]],
    [0, 0.05, 0],
    "along origin",
  );
  nearTriple(direction(port(tubeProduct, "along"), [0, 1, 0]), [0, 1, 0], "along tangent +Y");
  nearTriple(
    [port(tubeProduct, "normal").xyz[0], port(tubeProduct, "normal").xyz[1], port(tubeProduct, "normal").xyz[2]],
    [0, 0.15, 0],
    "normal station origin",
  );
  nearTriple(direction(port(tubeProduct, "normal"), [0, 1, 0]), [1, 0, 0], "normal station +Y");
});

test("local frame passes faulty projection inputs to compiler findings", () => {
  const leaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [{ y: 0, outer: 0.05 }, { y: 0.2, outer: 0.05 }],
      },
      ...MATTER,
    },
    ports: {
      base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), "base"),
      bad: {
        ...AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), "support"),
        project: AutoMovieArchetypeLocalFrame.projectAlong(1.5),
      },
      good: {
        ...AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), "support"),
        project: AutoMovieArchetypeLocalFrame.projectAlong(0.5),
      },
    },
  });
  const product = readPartProducts(compiler, leaf);
  assert.ok(product.errors.length >= 1, JSON.stringify(product.errors));
  assert.ok(product.ports?.base, "base port remains");
  assert.ok(product.ports?.good, "valid sibling projection remains");
  assert.equal(product.ports?.bad, undefined, "faulty projection is omitted");
});

function identityPort(x: number, accepts: IAutoMoviePartPort["accepts"]): IAutoMoviePartPort {
  return AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([x, 0, 0], [0, 0, 0, 1]), accepts);
}

function acrossPort(x: number, accepts: IAutoMoviePartPort["accepts"]): IAutoMoviePartPort {
  return AutoMovieArchetypeLocalFrame.port(
    AutoMovieArchetypeLocalFrame.turns([x, 0, 0], [{ axis: "z", degrees: -90 }]),
    accepts,
  );
}

function hingedPart(
  joints: readonly (readonly [name: string, x: number, axis: "up" | "across"])[],
  symmetry: AutoMovieArchetypeLocalFrame.Symmetry,
): IAutoMoviePartAssembly {
  const mounts: Record<string, IAutoMoviePartPort> = {};
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  for (const [index, [name, x, axis]] of joints.entries()) {
    const mount = axis === "up" ? identityPort : acrossPort;
    mounts[`mount${index}`] = mount(x, "support");
    uses[`part${index}`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "sphere", radius: 0.05 },
        ...MATTER,
      },
      ports: { base: mount(0, "base") },
    }));
    joins[name] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", `mount${index}`), AutoMovieArchetypePart.ref(`part${index}`, "base"), [-360, 360]);
    controls[name] = { joint: name };
  }
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts)), ...uses },
    joins,
    controls,
    rig: { symmetries: [symmetry] },
  });
}

function channelPart(symmetry: AutoMovieArchetypeLocalFrame.Symmetry): IAutoMoviePartAssembly {
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
          ...MATTER,
        },
        ports: { base: identityPort(0, "base") },
      })),
    },
    joins: {},
    rig: {
      channels: [
        { id: "leftWheel", unit: "deg", range: { least: -360, most: 360 }, rest: 0 },
        { id: "rightWheel", unit: "deg", range: { least: -360, most: 360 }, rest: 0 },
        { id: "leftPedal", unit: "deg", range: { least: -360, most: 360 }, rest: 0 },
        { id: "rightPedal", unit: "deg", range: { least: -360, most: 360 }, rest: 0 },
      ],
      symmetries: [symmetry],
    },
  });
}

function image(symmetry: IAutoMovieRigSymmetry, of: string, value: number): number {
  const law = symmetry.values.find(({ coordinate }) => coordinate.of === of);
  return law === undefined ? value : value * law.factor + law.offset;
}

function lawOf(symmetry: IAutoMovieRigSymmetry, of: string): { factor: number; offset: number } {
  const law = symmetry.values.find(({ coordinate }) => coordinate.of === of);
  assert.ok(law, of);
  return { factor: law.factor, offset: law.offset };
}

function readSymmetry(
  thing: IAutoMoviePartAssembly,
  draw?: IAutoMovieModelDraw,
): IAutoMovieRigSymmetry {
  const result = readPartProducts(compiler, draw === undefined ? thing : AutoMovieArchetypePart.use(thing, { draw }));
  assert.deepEqual(result.errors, []);
  const symmetry = result.symmetries?.[0];
  assert.ok(symmetry);
  return symmetry;
}

test("local frame mirrorSides maps opposed wheels both ways across its plane", () => {
  const symmetry = AutoMovieArchetypeLocalFrame.mirrorSides({
    id: "mirror",
    across: "x",
    pairs: [["leftWheel", "rightWheel"]],
    opposed: ["leftWheel"],
  });
  const read = readSymmetry(hingedPart([["leftWheel", 0.5, "up"], ["rightWheel", -0.5, "up"]], symmetry));
  assert.equal(image(read, "leftWheel", 30), -30);
  assert.equal(image(read, "rightWheel", -30), 30);
  assert.deepEqual(lawOf(read, "leftWheel"), { factor: -1, offset: 0 });
  assert.deepEqual(lawOf(read, "rightWheel"), { factor: -1, offset: 0 });
  assert.ok(read.parts.some(({ from, to }) => from === "leftWheel" && to === "rightWheel"));
  assert.ok(read.parts.some(({ from, to }) => from === "rightWheel" && to === "leftWheel"));

  const control = readPartProducts(compiler, hingedPart(
    [["leftWheel", 0.5, "up"], ["rightWheel", -0.5, "up"]],
    AutoMovieArchetypeLocalFrame.mirrorSides({ id: "mirror", across: "x", pairs: [["leftWheel", "rightWheel"]] }),
  ));
  const plain = control.symmetries?.[0];
  assert.ok(plain);
  assert.equal(image(plain, "leftWheel", 30), 30);
  assert.equal(plain.values.length, 0);
});

test("local frame mirrorSides offsets pedals both ways and combines with opposed", () => {
  const pedals = readSymmetry(hingedPart(
    [["leftPedal", 0.2, "across"], ["rightPedal", -0.2, "across"]],
    AutoMovieArchetypeLocalFrame.mirrorSides({
      id: "mirror",
      across: "x",
      pairs: [["leftPedal", "rightPedal"]],
      offsets: { leftPedal: 180 },
    }),
  ));
  assert.deepEqual(lawOf(pedals, "leftPedal"), { factor: 1, offset: 180 });
  assert.deepEqual(lawOf(pedals, "rightPedal"), { factor: 1, offset: -180 });
  assert.equal(image(pedals, "rightPedal", image(pedals, "leftPedal", 30)), 30);

  const both = readSymmetry(hingedPart(
    [["leftWheel", 0.5, "up"], ["rightWheel", -0.5, "up"]],
    AutoMovieArchetypeLocalFrame.mirrorSides({
      id: "mirror",
      across: "x",
      pairs: [["leftWheel", "rightWheel"]],
      opposed: ["leftWheel"],
      offsets: { leftWheel: 10 },
    }),
  ));
  assert.equal(image(both, "leftWheel", 30), -20);
  assert.equal(image(both, "rightWheel", -20), 30);
  assert.deepEqual(lawOf(both, "leftWheel"), { factor: -1, offset: 10 });
  assert.deepEqual(lawOf(both, "rightWheel"), { factor: -1, offset: 10 });
});

test("local frame mirrorSides conditions filter one coordinate pair and keep the other", () => {
  const mirror = AutoMovieArchetypeLocalFrame.mirrorSides({
    id: "mirror",
    across: "x",
    pairs: [["leftWheel", "rightWheel"], ["leftPedal", "rightPedal"]],
    opposed: ["leftWheel", "leftPedal"],
    conditions: {
      leftWheel: { operator: ">", left: { dimension: "show" }, right: 0 },
    },
  });
  const draw = (show: number): IAutoMovieModelDraw => ({
    family: "mirror-condition",
    units: { show: "" },
    fixed: { show },
  });
  const off = readSymmetry(channelPart(mirror), draw(0));
  assert.deepEqual(off.values.map(({ coordinate }) => coordinate.of).sort(), ["leftPedal", "rightPedal"]);
  assert.equal(image(off, "leftPedal", 30), -30);
  assert.equal(image(off, "rightPedal", -30), 30);
  const on = readSymmetry(channelPart(mirror), draw(1));
  assert.deepEqual(on.values.map(({ coordinate }) => coordinate.of).sort(), [
    "leftPedal", "leftWheel", "rightPedal", "rightWheel",
  ]);
  assert.equal(image(on, "leftWheel", 30), -30);
  assert.equal(image(on, "rightWheel", -30), 30);
});

test("local frame mirrorSides reports a missing name and keeps the other pair", () => {
  const result = readPartProducts(compiler, hingedPart(
    [["leftWheel", 0.5, "up"], ["rightWheel", -0.5, "up"]],
    AutoMovieArchetypeLocalFrame.mirrorSides({
      id: "mirror",
      across: "x",
      pairs: [["leftWheel", "rightWheel"], ["leftGhost", "rightGhost"]],
      opposed: ["leftWheel"],
    }),
  ));
  assert.ok(result.errors.length > 0);
  assert.ok(result.errors.every(({ kind }) => kind === "reference"));
  const symmetry = result.symmetries?.[0];
  assert.ok(symmetry);
  assert.ok(symmetry.parts.some(({ from, to }) => from === "leftWheel" && to === "rightWheel"));
  assert.ok(symmetry.parts.some(({ from, to }) => from === "rightWheel" && to === "leftWheel"));
  assert.equal(symmetry.parts.some(({ from }) => from === "leftGhost"), false);
});

test("local frame mirrorSides sets the stated axis as mirror plane normal", () => {
  for (const [across, normal] of [
    ["x", { x: 1, y: 0, z: 0 }],
    ["y", { x: 0, y: 1, z: 0 }],
    ["z", { x: 0, y: 0, z: 1 }],
  ] as const) {
    const symmetry = AutoMovieArchetypeLocalFrame.mirrorSides({ id: "mirror", across, pairs: [] });
    assert.deepEqual(symmetry.map, {
      type: "mirror",
      point: { x: 0, y: 0, z: 0 },
      normal,
    });
  }
});
