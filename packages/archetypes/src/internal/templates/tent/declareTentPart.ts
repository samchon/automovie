import { TENT_BUILD } from "./TENT_BUILD";
import { TENT_COLORS } from "./TENT_COLORS";
import { TENT_BANDS } from "./TENT_BANDS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeTent } from "../../../templates/nature/AutoMovieArchetypeTent";
import { TENT_RIDGE } from "./TENT_RIDGE";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Size = Exclude<AutoMovieArchetypeTent.Size, "mass">;
type Q = readonly [number, number, number, number];

/** Thickness of the cloth, metres, estimated. */
const CANVAS: number = 0.00075;

/** Default surface roughness for tent panels and hardware. */
const ROUGHNESS: number = 0.8;

const IDENTITY_Q: Q = [0, 0, 0, 1];
const Y_TO_NEG_Y_Q: Q = [1, 0, 0, 0];
const Y_TO_POS_Z_Q: Q = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];
const OUT_POS_Z_ALONG_POS_Y: Q = [0.5, 0.5, 0.5, 0.5];
const OUT_NEG_Z_ALONG_POS_Y: Q = [-0.5, -0.5, 0.5, 0.5];
const OUT_POS_X_ALONG_POS_Y: Q = [Math.SQRT1_2, Math.SQRT1_2, 0, 0];
const OUT_NEG_X_ALONG_POS_Y: Q = [0, 0, Math.SQRT1_2, Math.SQRT1_2];

const SIDES = [
  ["Left", 1],
  ["Right", -1],
] as const;
const ENDS = [
  ["Front", 1],
  ["Back", -1],
] as const;
const ROWS = [
  ["Front", 1],
  ["Middle", 0],
  ["Back", -1],
] as const;

/**
 * Declare an outer ridge tent with vestibules, inner cabin, poles, pegs, guy lines,
 * dual-detail hip roof ends and four hinged door flaps with mirror symmetries.
 */
export function declareTentPart(
  input: AutoMovieArchetypeTent.IPartParams = {},
): IAutoMoviePartAssembly {
  const defaultBuild: Readonly<AutoMovieArchetypeTent.IBuild> = TENT_BUILD;
  const defaultColors: Readonly<Record<AutoMovieArchetypeTent.Colored, string>> = TENT_COLORS;
  const bandsByKind: typeof AutoMovieArchetypeTent.BANDS = TENT_BANDS;
  const bands = bandsByKind[input.kind ?? "reliefFamily"];
  const middleOf = (band: { readonly minimum: IAutoMovieModelDeclaration.IExpression<never>; readonly maximum: IAutoMovieModelDeclaration.IExpression<never> }): M =>
    AutoMovieArchetypeMeasure.product<never>([0.5, AutoMovieArchetypeMeasure.sum<never>([band.minimum, band.maximum])]);
  const size = (name: Exclude<Size, "canvas">): M =>
    input[name] ?? middleOf(bands[name]);
  const build: AutoMovieArchetypeTent.IBuild = {
    ...defaultBuild,
    ...input.build,
  };
  const { pole, line, reach, peg } = build;
  const cloth: string = input.material ?? "canvas";
  const canvas: M = input.canvas ?? CANVAS;
  const colors = { ...defaultColors, ...input.colors };
  const identityFrame = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const width = size("width");
  const ridge = size("ridge");
  const centre = size("centre");
  const wall = size("wall");
  const base = size("base");
  const endWidth = size("endWidth");
  const door = size("door");
  const doorWidth = size("doorWidth");
  const cabinWidth = size("cabinWidth");
  const cabinLength = size("cabinLength");
  const cabinCentre = size("cabinCentre");
  const cabinWall = size("cabinWall");
  const innerWidth = size("innerWidth");
  const innerHeight = size("innerHeight");

  const half = (value: M, sign: number = 1): M =>
    AutoMovieArchetypeMeasure.product([0.5 * sign, value]);
  const halfCanvas: M = half(canvas);

  const tentPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identityFrame, "both"),
  };
  const tentSites: Record<string, AutoMovieArchetypeContact.Site> = {};
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("tent", "base"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};

  const mountLeaf = (
    owner: string,
    ownerPorts: Record<string, IAutoMoviePartPort>,
    key: string,
    leaf: IAutoMoviePartLeaf,
    frame: IAutoMoviePartPort["frame"],
  ): void => {
    const useKey = `${owner}/${key}`;
    const portKey = `solid/${key}`;
    ownerPorts[portKey] = AutoMovieArchetypeLocalFrame.port(frame, "both");
    uses[useKey] = AutoMovieArchetypePart.use(leaf);
    joins[useKey] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(owner, portKey),
      AutoMovieArchetypePart.ref(useKey, "origin"),
    );
  };

  const sheetLeaf = (
    shape: readonly [M, M, M],
    share: number,
    options: {
      readonly material?: string;
      readonly color?: string;
      readonly origin?: readonly [M, M, M];
      readonly drawing?: IAutoMoviePartLeaf["drawing"];
    } = {},
  ): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: shape[0], height: shape[1], depth: shape[2] },
        material: options.material ?? cloth,
        color: options.color ?? colors.outer,
        roughness: ROUGHNESS,
        weight: { type: "allocated", share },
      },
      ports: {
        origin: AutoMovieArchetypeLocalFrame.port(
          AutoMovieArchetypeLocalFrame.turns(options.origin ?? [0, 0, 0], []),
          "base",
        ),
      },
      ...(options.drawing === undefined ? {} : { drawing: options.drawing }),
    });

  const rodLeaf = (
    length: M,
    radius: number,
    share: number,
    paint: AutoMovieArchetypeTent.Colored = "poles",
  ): IAutoMoviePartLeaf => {
    const bar = AutoMovieArchetypeBar.straight({
      matter: {
        material: "steel",
        color: colors[paint],
        roughness: ROUGHNESS,
        weight: { type: "allocated", share },
      },
      length,
      radius,
    });
    return AutoMovieArchetypePart.leaf({
      element: bar.element,
      ports: {
        ...bar.ports,
        origin: AutoMovieArchetypeLocalFrame.port(identityFrame, "base"),
      },
    });
  };

  const bearer: M = AutoMovieArchetypeMeasure.difference(centre, AutoMovieArchetypeMeasure.quantity("poleDrop"));
  const out: M = AutoMovieArchetypeMeasure.product([reach, wall]);
  const run: M = half(AutoMovieArchetypeMeasure.difference(base, ridge));
  const drop: M = AutoMovieArchetypeMeasure.difference(centre, door);
  const fallen: M = AutoMovieArchetypeMeasure.quantity("hipLength");

  mountLeaf(
    "tent",
    tentPorts,
    "groundsheet",
    sheetLeaf(
      [
        AutoMovieArchetypeMeasure.difference(cabinWidth, AutoMovieArchetypeMeasure.product([2, canvas])),
        canvas,
        AutoMovieArchetypeMeasure.difference(cabinLength, AutoMovieArchetypeMeasure.product([2, canvas])),
      ],
      6,
      { material: "tarp", color: colors.groundsheet },
    ),
    AutoMovieArchetypeLocalFrame.turns([0, halfCanvas, 0], []),
  );
  mountLeaf(
    "tent",
    tentPorts,
    "poleRidge",
    rodLeaf(ridge, pole, 2),
    AutoMovieArchetypeLocalFrame.quaternion([0, bearer, half(ridge, -1)], Y_TO_POS_Z_Q),
  );
  mountLeaf(
    "tent",
    tentPorts,
    "poleMiddle",
    rodLeaf(AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.difference(bearer, pole), canvas), pole, 1),
    AutoMovieArchetypeLocalFrame.turns([0, canvas, 0], []),
  );

  const mountFall = (
    key: string,
    side: 1 | -1,
    roof: "roof" | "inner",
    [wide, high, low, long]: readonly [M, M, M, M],
    share: number,
    color: string,
  ): void => {
    const across = half(wide);
    mountLeaf(
      "tent",
      tentPorts,
      key,
      sheetLeaf([AutoMovieArchetypeMeasure.quantity(`${roof}Length`), canvas, long], share, {
        color,
        origin: [0, half(canvas, -1), 0],
      }),
      AutoMovieArchetypeLocalFrame.turns(
        [AutoMovieArchetypeMeasure.product([0.5 * side, across]), half(AutoMovieArchetypeMeasure.sum([high, low])), 0],
        [{ axis: "z", degrees: AutoMovieArchetypeMeasure.product([-side, AutoMovieArchetypeMeasure.quantity(`${roof}Pitch`)]) }],
      ),
    );
  };

  for (const [name, x] of SIDES) {
    mountLeaf(
      "tent",
      tentPorts,
      `wall${name}`,
      sheetLeaf([canvas, wall, ridge], 3),
      AutoMovieArchetypeLocalFrame.turns(
        [AutoMovieArchetypeMeasure.product([x, AutoMovieArchetypeMeasure.difference(half(width), halfCanvas)]), half(wall), 0],
        [],
      ),
    );
    mountFall(`roof${name}`, x, "roof", [width, centre, wall, ridge], 5, colors.outer);
    mountLeaf(
      "tent",
      tentPorts,
      `innerWall${name}`,
      sheetLeaf([canvas, cabinWall, AutoMovieArchetypeMeasure.difference(cabinLength, AutoMovieArchetypeMeasure.product([2, canvas]))], 2, { color: colors.inner }),
      AutoMovieArchetypeLocalFrame.turns(
        [AutoMovieArchetypeMeasure.product([x, AutoMovieArchetypeMeasure.difference(half(cabinWidth), halfCanvas)]), half(cabinWall), 0],
        [],
      ),
    );
    mountFall(`innerRoof${name}`, x, "inner", [cabinWidth, cabinCentre, cabinWall, cabinLength], 4, colors.inner);
    for (const [row, z] of ROWS) {
      const along = half(ridge, z);
      const stake: M = AutoMovieArchetypeMeasure.product([x, AutoMovieArchetypeMeasure.sum([half(width), out])]);
      mountLeaf(
        "tent",
        tentPorts,
        `peg${row}${name}`,
        rodLeaf(peg.stands, peg.radius, 0.1, "pegs"),
        AutoMovieArchetypeLocalFrame.turns([stake, 0, along], []),
      );
      mountLeaf(
        "tent",
        tentPorts,
        `line${row}${name}`,
        rodLeaf(AutoMovieArchetypeMeasure.quantity("lineLength"), line, 0.1, "lines"),
        AutoMovieArchetypeLocalFrame.turns([stake, peg.stands, along], [
          { axis: "y", degrees: -90 * x },
          { axis: "x", degrees: AutoMovieArchetypeMeasure.quantity("lineLean") },
        ]),
      );
    }
  }

  const insideFrame = AutoMovieArchetypeLocalFrame.turns([0, canvas, 0], []);
  tentPorts.inside = AutoMovieArchetypeLocalFrame.port(insideFrame, "both");
  tentSites.inside = AutoMovieArchetypeContact.top({
    frame: insideFrame,
    width: cabinWidth,
    depth: cabinLength,
  });
  ports.inside = AutoMovieArchetypePart.ref("tent", "inside");
  sites.inside = AutoMovieArchetypePart.ref("tent", "inside");

  for (const [end, z] of ENDS) {
    mountLeaf(
      "tent",
      tentPorts,
      `hip${end}`,
      sheetLeaf([endWidth, canvas, fallen], 3, {
        drawing: roofEnd({
          near: strip(AutoMovieArchetypeMeasure.product([z, run]), door, canvas, [width, centre, wall]),
          far: strip(0, door, canvas, [endWidth, door, door]),
          axis: {
            type: "straight",
            origin: { x: 0, y: 0, z: half(fallen, z) },
            u: { x: 1, y: 0, z: 0 },
            v: {
              x: 0,
              y: AutoMovieArchetypeMeasure.ratio(run, fallen),
              z: AutoMovieArchetypeMeasure.product([-z, AutoMovieArchetypeMeasure.ratio(drop, fallen)]),
            },
          },
          end: z,
        }),
      }),
      AutoMovieArchetypeLocalFrame.turns(
        [0, half(AutoMovieArchetypeMeasure.sum([centre, door])), AutoMovieArchetypeMeasure.product([0.25 * z, AutoMovieArchetypeMeasure.sum([base, ridge])])],
        [{ axis: "x", degrees: AutoMovieArchetypeMeasure.product([z, AutoMovieArchetypeMeasure.quantity("hipPitch")]) }],
      ),
    );
    const gable = half(AutoMovieArchetypeMeasure.difference(cabinWidth, innerWidth));
    const back = AutoMovieArchetypeMeasure.product([z, AutoMovieArchetypeMeasure.difference(half(cabinLength), halfCanvas)]);
    mountLeaf(
      "tent",
      tentPorts,
      `innerLintel${end}`,
      sheetLeaf([innerWidth, AutoMovieArchetypeMeasure.difference(cabinCentre, innerHeight), canvas], 0.5, { color: colors.inner }),
      AutoMovieArchetypeLocalFrame.turns([0, half(AutoMovieArchetypeMeasure.sum([cabinCentre, innerHeight])), back], []),
    );
    for (const [name, x] of SIDES) {
      mountLeaf(
        "tent",
        tentPorts,
        `vestibule${end}${name}`,
        sheetLeaf([canvas, wall, AutoMovieArchetypeMeasure.quantity("sideLength")], 1),
        AutoMovieArchetypeLocalFrame.turns(
          [
            AutoMovieArchetypeMeasure.product([0.25 * x, AutoMovieArchetypeMeasure.sum([width, endWidth])]),
            half(wall),
            AutoMovieArchetypeMeasure.product([0.25 * z, AutoMovieArchetypeMeasure.sum([base, ridge])]),
          ],
          [{ axis: "y", degrees: AutoMovieArchetypeMeasure.product([-x * z, AutoMovieArchetypeMeasure.quantity("sideLean")]) }],
        ),
      );
      mountLeaf(
        "tent",
        tentPorts,
        `jamb${end}${name}`,
        sheetLeaf([half(AutoMovieArchetypeMeasure.difference(endWidth, doorWidth)), door, canvas], 0.1),
        AutoMovieArchetypeLocalFrame.turns(
          [
            AutoMovieArchetypeMeasure.product([0.25 * x, AutoMovieArchetypeMeasure.sum([endWidth, doorWidth])]),
            half(door),
            AutoMovieArchetypeMeasure.product([z, AutoMovieArchetypeMeasure.difference(half(base), halfCanvas)]),
          ],
          [],
        ),
      );
      mountLeaf(
        "tent",
        tentPorts,
        `innerGable${end}${name}`,
        sheetLeaf([gable, cabinWall, canvas], 1, { color: colors.inner }),
        AutoMovieArchetypeLocalFrame.turns(
          [AutoMovieArchetypeMeasure.product([0.25 * x, AutoMovieArchetypeMeasure.sum([cabinWidth, innerWidth])]), half(cabinWall), back],
          [],
        ),
      );
      mountLeaf(
        "tent",
        tentPorts,
        `pole${end}${name}`,
        rodLeaf(wall, pole, 0.7),
        AutoMovieArchetypeLocalFrame.turns(
          [
            AutoMovieArchetypeMeasure.product([x, AutoMovieArchetypeMeasure.difference(half(width), AutoMovieArchetypeMeasure.sum([canvas, pole]))]),
            0,
            AutoMovieArchetypeMeasure.product([z, AutoMovieArchetypeMeasure.difference(half(ridge), pole)]),
          ],
          [],
        ),
      );

      const flap: string = `${end === "Front" ? "front" : "back"}${name}Flap`;
      const seamZ: M = AutoMovieArchetypeMeasure.product([z, AutoMovieArchetypeMeasure.difference(half(base), canvas)]);
      const leafLen: M = half(doorWidth);
      const hemX: M = AutoMovieArchetypeMeasure.product([x, AutoMovieArchetypeMeasure.sum([half(doorWidth), halfCanvas])]);
      const jointFrame = AutoMovieArchetypeLocalFrame.quaternion(
        [AutoMovieArchetypeMeasure.product([x, half(doorWidth)]), 0, seamZ],
        x === z ? IDENTITY_Q : Y_TO_NEG_Y_Q,
      );
      const portKey = `joint/${flap}`;
      tentPorts[portKey] = AutoMovieArchetypeLocalFrame.port(jointFrame, "both");
      const flapPorts: Record<string, IAutoMoviePartPort> = {
        [portKey]: AutoMovieArchetypeLocalFrame.port(jointFrame, "base"),
      };
      const edgeFrame = AutoMovieArchetypeLocalFrame.quaternion(
        [hemX, half(door), AutoMovieArchetypeMeasure.difference(seamZ, AutoMovieArchetypeMeasure.product([z, leafLen]))],
        x === 1 ? OUT_NEG_X_ALONG_POS_Y : OUT_POS_X_ALONG_POS_Y,
      );
      const seamFrame = AutoMovieArchetypeLocalFrame.quaternion(
        [hemX, half(door), seamZ],
        z === 1 ? OUT_POS_Z_ALONG_POS_Y : OUT_NEG_Z_ALONG_POS_Y,
      );
      flapPorts[`${flap}Edge`] = AutoMovieArchetypeLocalFrame.port(edgeFrame, "both");
      flapPorts[`${flap}Seam`] = AutoMovieArchetypeLocalFrame.port(seamFrame, "both");
      const flapSites: Record<string, AutoMovieArchetypeContact.Site> = {
        [`${flap}Edge`]: AutoMovieArchetypeContact.edge({
          frame: edgeFrame,
          length: door,
        }),
        [`${flap}Seam`]: AutoMovieArchetypeContact.edge({
          frame: seamFrame,
          length: door,
        }),
      };
      mountLeaf(
        flap,
        flapPorts,
        "flap",
        sheetLeaf([canvas, door, leafLen], 0.5),
        AutoMovieArchetypeLocalFrame.turns(
          [hemX, half(door), AutoMovieArchetypeMeasure.difference(seamZ, AutoMovieArchetypeMeasure.product([0.5 * z, leafLen]))],
          [],
        ),
      );
      uses[flap] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(flapPorts, flapSites));
      joins[flap] = AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("tent", portKey),
        AutoMovieArchetypePart.ref(flap, portKey),
        [0, 90],
      );
      controls[flap] = { joint: flap };
      ports[`${flap}Edge`] = AutoMovieArchetypePart.ref(flap, `${flap}Edge`);
      sites[`${flap}Edge`] = AutoMovieArchetypePart.ref(flap, `${flap}Edge`);
      ports[`${flap}Seam`] = AutoMovieArchetypePart.ref(flap, `${flap}Seam`);
      sites[`${flap}Seam`] = AutoMovieArchetypePart.ref(flap, `${flap}Seam`);
    }
    const lower: string = end === "Front" ? "front" : "back";
    const outerDoorFrame = AutoMovieArchetypeLocalFrame.turns([0, 0, half(base, z)], []);
    const innerDoorFrame = AutoMovieArchetypeLocalFrame.turns([0, 0, half(cabinLength, z)], []);
    tentPorts[`${lower}Door`] = AutoMovieArchetypeLocalFrame.port(outerDoorFrame, "both");
    tentPorts[`${lower}InnerDoor`] = AutoMovieArchetypeLocalFrame.port(innerDoorFrame, "both");
    const outerDoorSite = AutoMovieArchetypeContact.opening({
      frame: outerDoorFrame,
      width: doorWidth,
      height: door,
    });
    const innerDoorSite = AutoMovieArchetypeContact.opening({
      frame: innerDoorFrame,
      width: innerWidth,
      height: innerHeight,
    });
    tentSites[`${lower}Door`] = outerDoorSite;
    tentSites[`${lower}InnerDoor`] = innerDoorSite;
    ports[`${lower}Door`] = AutoMovieArchetypePart.ref("tent", `${lower}Door`);
    sites[`${lower}Door`] = AutoMovieArchetypePart.ref("tent", `${lower}Door`);
    ports[`${lower}InnerDoor`] = AutoMovieArchetypePart.ref("tent", `${lower}InnerDoor`);
    sites[`${lower}InnerDoor`] = AutoMovieArchetypePart.ref("tent", `${lower}InnerDoor`);
  }

  uses.tent = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(tentPorts, tentSites));

  const innerAssembly = AutoMovieArchetypePart.assemble({
    base: "tent",
    uses,
    joins,
    ports,
    sites,
    controls,
    totalKg: input.massKg ?? middleOf(bands.mass),
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "mirror",
          across: "x",
          pairs: [
            ["frontLeftFlap", "frontRightFlap"],
            ["backLeftFlap", "backRightFlap"],
            ["frontLeftFlapEdge", "frontRightFlapEdge"],
            ["backLeftFlapEdge", "backRightFlapEdge"],
            ["frontLeftFlapSeam", "frontRightFlapSeam"],
            ["backLeftFlapSeam", "backRightFlapSeam"],
          ],
        }),
      ],
    },
  });

  const forwarded = <T extends Record<string, unknown>>(map: T | undefined) =>
    Object.fromEntries(
      Object.keys(map ?? {}).map((name) => [name, AutoMovieArchetypePart.ref("drawn", name)]),
    );

  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(innerAssembly, {
        bindings: {
          width,
          ridge,
          cabinWidth,
          cabinLength,
          innerHeight,
          innerRoofAtDoor: AutoMovieArchetypeMeasure.difference(
            cabinCentre,
            AutoMovieArchetypeMeasure.product([
              AutoMovieArchetypeMeasure.ratio(innerWidth, cabinWidth),
              AutoMovieArchetypeMeasure.difference(cabinCentre, cabinWall),
            ]),
          ),
          roofRun: half(width),
          roofRise: AutoMovieArchetypeMeasure.difference(centre, wall),
          poleRadius: pole,
          innerRun: half(cabinWidth),
          innerRise: AutoMovieArchetypeMeasure.difference(cabinCentre, cabinWall),
          pegOffset: out,
          lineRise: AutoMovieArchetypeMeasure.difference(wall, peg.stands),
          hipRun: run,
          hipDrop: drop,
          sideInset: half(AutoMovieArchetypeMeasure.difference(width, endWidth)),
        },
        draw: AutoMovieArchetypeDraw.draw<
          keyof typeof TENT_RIDGE.units
          | "width"
          | "ridge"
          | "cabinWidth"
          | "cabinLength"
          | "innerHeight"
          | "innerRoofAtDoor"
          | "roofLength"
          | "innerRun"
          | "innerRise"
          | "innerLength"
          | "innerPitch"
          | "pegOffset"
          | "lineRise"
          | "lineLength"
          | "lineLean"
          | "hipRun"
          | "hipDrop"
          | "hipLength"
          | "hipPitch"
          | "sideInset"
          | "sideLength"
          | "sideLean"
        >({
          family: "tentPanels",
          units: {
            ...TENT_RIDGE.units,
            width: "m",
            ridge: "m",
            cabinWidth: "m",
            cabinLength: "m",
            innerHeight: "m",
            innerRoofAtDoor: "m",
            roofLength: "m",
            innerRun: "m",
            innerRise: "m",
            innerLength: "m",
            innerPitch: "degrees",
            pegOffset: "m",
            lineRise: "m",
            lineLength: "m",
            lineLean: "degrees",
            hipRun: "m",
            hipDrop: "m",
            hipLength: "m",
            hipPitch: "degrees",
            sideInset: "m",
            sideLength: "m",
            sideLean: "degrees",
          },
          constraints: [
            AutoMovieArchetypeDraw.constraint({
              terms: { ridge: 1, cabinLength: -1 },
              minimum: 0,
              reason: "The inner tent enters the vestibule cloth.",
            }),
            AutoMovieArchetypeDraw.constraint({
              terms: { innerRoofAtDoor: 1, innerHeight: -1 },
              minimum: 0,
              reason: "The inner doorway crosses itself through the roof.",
            }),
            AutoMovieArchetypeDraw.constraint({
              terms: { width: 1, cabinWidth: -1 },
              minimum: 0,
              open: "minimum",
              reason: "The inner tent stands between the outer tent's side walls.",
            }),
          ],
          laws: {
            ...TENT_RIDGE.laws,
            roofLength: { type: "distance", offsets: ["roofRun", "roofRise"] },
            innerLength: { type: "distance", offsets: ["innerRun", "innerRise"] },
            innerPitch: { type: "inclination", rise: "innerRise", run: "innerRun" },
            lineLength: { type: "distance", offsets: ["lineRise", "pegOffset"] },
            lineLean: { type: "inclination", rise: "pegOffset", run: "lineRise" },
            hipLength: { type: "distance", offsets: ["hipRun", "hipDrop"] },
            hipPitch: { type: "inclination", rise: "hipDrop", run: "hipRun" },
            sideLength: { type: "distance", offsets: ["hipRun", "sideInset"] },
            sideLean: { type: "inclination", rise: "sideInset", run: "hipRun" },
          },
        }),
      }),
    },
    joins: {},
    ports: forwarded(innerAssembly.ports),
    sites: forwarded(innerAssembly.sites),
    controls: forwarded(innerAssembly.controls),
  });
}

/** Upright chevron profile of a roof end at one station back from the outer door. */
function strip(
  station: M,
  level: M,
  canvas: M,
  [wide, middle, side]: readonly [M, M, M],
): AutoMovieArchetypeSketch.ISection {
  const point = (x: M, y: M): AutoMovieArchetypeSketch.ISection["outline"][number] => ({
    point: [x, AutoMovieArchetypeMeasure.difference(y, level)],
    corner: true,
  });
  const across = AutoMovieArchetypeMeasure.product([0.5, wide]);
  const other = AutoMovieArchetypeMeasure.product([-0.5, wide]);
  return AutoMovieArchetypeSketch.section<string>(station, [
    point(across, side),
    point(across, AutoMovieArchetypeMeasure.sum([side, canvas])),
    point(0, AutoMovieArchetypeMeasure.sum([middle, canvas])),
    point(other, AutoMovieArchetypeMeasure.sum([side, canvas])),
    point(other, side),
    point(0, middle),
  ]);
}

/** Full roof-end chevron loft in the turned frame of its hip panel. */
function roofEnd(input: {
  readonly near: AutoMovieArchetypeSketch.ISection;
  readonly far: AutoMovieArchetypeSketch.ISection;
  readonly axis: Parameters<typeof AutoMovieArchetypeSketch.loft<string>>[1];
  readonly end: number;
}): NonNullable<IAutoMoviePartLeaf["drawing"]> {
  const { near, far, axis, end } = input;
  return AutoMovieArchetypeSketch.loft<string>(end === 1 ? [far, near] : [near, far], axis);
}
