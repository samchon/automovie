import { FRYING_PAN_REFERENCE } from "./FRYING_PAN_REFERENCE";
import { FRYING_PAN_BUILD } from "./FRYING_PAN_BUILD";
import { FRYING_PAN_COLORS } from "./FRYING_PAN_COLORS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeFryingPan } from "../../../templates/props/AutoMovieArchetypeFryingPan";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
type Dim =
  | "diameter"
  | "depth"
  | "floorDiameter"
  | "wallThickness"
  | "handleLength"
  | "handleRise"
  | "handleWidth"
  | "handleThickness"
  | "mass"
  | "helperHandleLength"
  | "helperHandleWidth"
  | "helperHandleThickness";

function matter(kind: AutoMovieArchetypeMatter.Kind, allocated: boolean, color: string) {
  const base = allocated ? AutoMovieArchetypeMatter.shared(kind) : AutoMovieArchetypeMatter.weighed(kind);
  return { ...base, color };
}

function posLimit(source: string, unit: AutoMovieModelUnit = "m"): IAutoMovieModelLimit<Dim> {
  return { minimum: 0, maximum: null, open: "minimum", unit, source };
}

/**
 * A skillet formed from a public turned vessel, bracket, steel tang, angled wooden handle
 * and optional U-loop helper handle opposite the long handle.
 */
export function declareFryingPanPart(
  params: AutoMovieArchetypeFryingPan.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeFryingPan.REFERENCE = FRYING_PAN_REFERENCE;
  const stock: AutoMovieArchetypeFryingPan.IBuild = FRYING_PAN_BUILD;
  const colors: typeof AutoMovieArchetypeFryingPan.COLORS = FRYING_PAN_COLORS;
  const build: AutoMovieArchetypeFryingPan.IBuild = { ...stock, ...params.build };
  const diameter: Measure = params.diameter ?? reference.diameter;
  const depth: Measure = params.depth ?? reference.depth;
  const floorDiameter: Measure = params.floorDiameter ?? reference.floorDiameter;
  const wall: Measure = params.wallThickness ?? reference.wallThickness;
  const handleLength: Measure = params.handleLength ?? reference.handleLength;
  const handleRise: Measure = params.handleRise ?? reference.handleRise;
  const handleWidth: Measure = params.handleWidth ?? reference.handleWidth;
  const handleThickness: Measure = params.handleThickness ?? reference.handleThickness;
  const authored =
    params.diameter !== undefined ||
    params.depth !== undefined ||
    params.floorDiameter !== undefined ||
    params.wallThickness !== undefined ||
    params.handleLength !== undefined ||
    params.handleRise !== undefined ||
    params.handleWidth !== undefined ||
    params.handleThickness !== undefined ||
    params.matter !== undefined ||
    params.helperHandle !== undefined ||
    params.build !== undefined;
  const allocated = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : reference.mass);
  const palette = { ...colors, ...params.colors };
  const panKind: AutoMovieArchetypeMatter.Kind = params.matter ?? "aluminium";

  const rim: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const foot: Measure = AutoMovieArchetypeMeasure.sum([
    AutoMovieArchetypeMeasure.product([0.5, floorDiameter]),
    wall,
  ]);
  const wallAt = (share: Measure): Measure =>
    AutoMovieArchetypeMeasure.sum([
      foot,
      AutoMovieArchetypeMeasure.product([share, AutoMovieArchetypeMeasure.difference(rim, foot)]),
    ]);

  const rootY: Measure = AutoMovieArchetypeMeasure.product([build.root, depth]);
  const fromZ: Measure = AutoMovieArchetypeMeasure.difference(
    wallAt(build.root),
    AutoMovieArchetypeMeasure.product([0.5, wall]),
  );
  const reachZ: Measure = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.difference(rim, wall), handleLength]),
    fromZ,
  );
  const heldShare: Measure = AutoMovieArchetypeMeasure.difference(1, build.tang);
  const lineLen: Measure = AutoMovieArchetypeMeasure.sqrt(
    AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([reachZ, reachZ]),
      AutoMovieArchetypeMeasure.product([handleRise, handleRise]),
    ]),
  );
  const tangLen: Measure = AutoMovieArchetypeMeasure.product([build.tang, lineLen]);
  const gripLen: Measure = AutoMovieArchetypeMeasure.product([heldShare, lineLen]);
  const gripRun: Measure = AutoMovieArchetypeMeasure.product([heldShare, handleLength]);

  const vessel = AutoMovieArchetypeTurned.vessel({
    matter: matter(panKind, allocated, palette.pan),
    stations: [{ y: 0, radius: foot }, { y: depth, radius: rim }],
    wall,
    floor: wall,
  });

  const bracketFromY: Measure = AutoMovieArchetypeMeasure.product([build.bracket.from, depth]);
  const bracketToY: Measure = AutoMovieArchetypeMeasure.product([build.bracket.to, depth]);
  const bracketHeight: Measure = AutoMovieArchetypeMeasure.difference(bracketToY, bracketFromY);
  const bracketMidY: Measure = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.sum([bracketFromY, bracketToY]),
  ]);
  const bracketThickness: Measure = AutoMovieArchetypeMeasure.product([build.bracketDepth, wall]);
  const bracketZ: Measure = wallAt(
    AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([build.bracket.from, build.bracket.to])]),
  );
  const handleBracket: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: handleWidth, height: bracketHeight, depth: bracketThickness },
      ...matter("steel", allocated, palette.fitting),
    },
    ports: { base: { frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] }, accepts: "base" } },
  });

  const tangWidth: Measure = AutoMovieArchetypeMeasure.product([build.tangWidth, handleWidth]);
  const tangThickness: Measure = AutoMovieArchetypeMeasure.product([build.tangThickness, handleThickness]);
  const tangLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: tangWidth, height: tangLen, depth: tangThickness },
      ...matter("steel", allocated, palette.fitting),
    },
    ports: {
      base: {
        frame: {
          type: "facing",
          xyz: [0, AutoMovieArchetypeMeasure.product([-0.5, tangLen]), 0],
          out: [0, 1, 0],
          along: [1, 0, 0],
        },
        accepts: "base",
      },
    },
  });

  const handleOffset: Measure = AutoMovieArchetypeMeasure.product([
    -1,
    AutoMovieArchetypeMeasure.sum([
      build.tang,
      AutoMovieArchetypeMeasure.product([0.5, heldShare]),
    ]),
    lineLen,
  ]);
  const handleSection = (
    y: Measure,
    widthScale: number,
  ): AutoMovieArchetypeSketch.ISection => {
    const hx: Measure = AutoMovieArchetypeMeasure.product([0.5, widthScale, handleWidth]);
    const hz: Measure = AutoMovieArchetypeMeasure.product([0.5, handleThickness]);
    return AutoMovieArchetypeSketch.section<string>(y, [
      { point: [AutoMovieArchetypeMeasure.product([-1, hx]), AutoMovieArchetypeMeasure.product([-1, hz])], corner: true },
      { point: [hx, AutoMovieArchetypeMeasure.product([-1, hz])], corner: true },
      { point: [hx, hz], corner: true },
      { point: [AutoMovieArchetypeMeasure.product([-1, hx]), hz], corner: true },
    ]);
  };
  const tangEndY: Measure = AutoMovieArchetypeMeasure.product([
    -0.5,
    AutoMovieArchetypeMeasure.difference(1, build.ends.tang),
    gripLen,
  ]);
  const tipEndY: Measure = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.difference(1, build.ends.tip),
    gripLen,
  ]);
  const handleLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: handleWidth, height: gripLen, depth: handleThickness },
      ...matter("wood", allocated, palette.handle),
    },
    drawing: AutoMovieArchetypeSketch.loft<string>([
      handleSection(AutoMovieArchetypeMeasure.product([-0.5, gripLen]), 0.96),
      handleSection(tangEndY, 1),
      handleSection(tipEndY, 1),
      handleSection(AutoMovieArchetypeMeasure.product([0.5, gripLen]), 0.96),
    ]),
    ports: {
      base: {
        frame: { type: "facing", xyz: [0, handleOffset, 0], out: [0, 1, 0], along: [1, 0, 0] },
        accepts: "base",
      },
    },
    sites: {
      grip: {
        frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, -1], along: [0, 1, 0] },
        surface: {
          type: "span",
          length: gripRun,
          radius: AutoMovieArchetypeMeasure.product([0.5, handleThickness]),
        },
        material: "wood",
      },
    },
  });

  const rigPorts: Record<string, ReturnType<typeof AutoMovieArchetypePart.frame>["ports"][string]> = {
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    bracket: { accepts: "support", frame: { type: "facing", xyz: [0, bracketMidY, bracketZ], out: [0, 1, 0], along: [1, 0, 0] } },
    handleRoot: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, rootY, fromZ], out: [0, handleRise, reachZ], along: [1, 0, 0] },
    },
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    pan: AutoMovieArchetypePart.use(vessel),
    handleBracket: AutoMovieArchetypePart.use(handleBracket),
    tang: AutoMovieArchetypePart.use(tangLeaf),
    handle: AutoMovieArchetypePart.use(handleLeaf),
  };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {
    pan: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("pan", "base")),
    handleBracket: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("rig", "bracket"),
      AutoMovieArchetypePart.ref("handleBracket", "base"),
    ),
    tang: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("rig", "handleRoot"),
      AutoMovieArchetypePart.ref("tang", "base"),
    ),
    handle: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("rig", "handleRoot"),
      AutoMovieArchetypePart.ref("handle", "base"),
    ),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    grip: AutoMovieArchetypePart.ref("handle", "grip"),
    inside: AutoMovieArchetypePart.ref("pan", "inside"),
    edge: AutoMovieArchetypePart.ref("pan", "edge"),
    mouth: AutoMovieArchetypePart.ref("pan", "mouth"),
    rest: AutoMovieArchetypePart.ref("pan", "rest"),
  };

  if (params.helperHandle !== undefined) {
    const helper = params.helperHandle;
    const hLen: Measure = helper.length;
    const hWidth: Measure = helper.width;
    const hThick: Measure = helper.thickness;
    const hRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, hThick]);
    const hY: Measure = AutoMovieArchetypeMeasure.product([build.helper, depth]);
    const wallR: Measure = wallAt(build.helper);
    const barZ: Measure = AutoMovieArchetypeMeasure.product([
      -1,
      AutoMovieArchetypeMeasure.sum([wallR, AutoMovieArchetypeMeasure.difference(hLen, hRadius)]),
    ]);
    const spanLen: Measure = AutoMovieArchetypeMeasure.sum([
      hWidth,
      AutoMovieArchetypeMeasure.product([2, hThick]),
    ]);
    const halfX: Measure = AutoMovieArchetypeMeasure.product([
      0.5,
      AutoMovieArchetypeMeasure.sum([hWidth, hThick]),
    ]);
    const footZ: Measure = AutoMovieArchetypeMeasure.product([
      -1,
      AutoMovieArchetypeMeasure.difference(
        AutoMovieArchetypeMeasure.sqrt(
          AutoMovieArchetypeMeasure.difference(
            AutoMovieArchetypeMeasure.product([wallR, wallR]),
            AutoMovieArchetypeMeasure.product([halfX, halfX]),
          ),
        ),
        wall,
      ),
    ]);
    const helperBar: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBar.between({
        matter: matter("steel", allocated, palette.fitting),
        from: [AutoMovieArchetypeMeasure.product([-0.5, spanLen]), hY, barZ],
        to: [AutoMovieArchetypeMeasure.product([0.5, spanLen]), hY, barZ],
        radius: hRadius,
      }),
      sites: {
        helperGrip: {
          frame: { type: "facing", xyz: [0, hY, barZ], out: [0, 1, 0], along: [1, 0, 0] },
          surface: { type: "span", length: hWidth, radius: hRadius },
          material: "steel",
        },
      },
    };
    const helperPostA = AutoMovieArchetypeBar.between({
      matter: matter("steel", allocated, palette.fitting),
      from: [halfX, hY, footZ],
      to: [halfX, hY, barZ],
      radius: hRadius,
    });
    const helperPostB = AutoMovieArchetypeBar.between({
      matter: matter("steel", allocated, palette.fitting),
      from: [AutoMovieArchetypeMeasure.product([-1, halfX]), hY, footZ],
      to: [AutoMovieArchetypeMeasure.product([-1, halfX]), hY, barZ],
      radius: hRadius,
    });
    uses.helperBar = AutoMovieArchetypePart.use(helperBar);
    uses.helperPostA = AutoMovieArchetypePart.use(helperPostA);
    uses.helperPostB = AutoMovieArchetypePart.use(helperPostB);
    joins.helperBar = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("helperBar", "base"));
    joins.helperPostA = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("helperPostA", "base"));
    joins.helperPostB = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("helperPostB", "base"));
    sites.helperGrip = AutoMovieArchetypePart.ref("helperBar", "helperGrip");
  }

  uses.rig = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(rigPorts));
  const inner = AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites,
  });

  const units: Partial<Record<Dim, AutoMovieModelUnit>> = {
    diameter: "m",
    depth: "m",
    floorDiameter: "m",
    wallThickness: "m",
    handleLength: "m",
    handleRise: "m",
    handleWidth: "m",
    handleThickness: "m",
    mass: "kg",
    ...(params.helperHandle !== undefined
      ? {
          helperHandleLength: "m" as const,
          helperHandleWidth: "m" as const,
          helperHandleThickness: "m" as const,
        }
      : {}),
  };
  const limits: Partial<Record<Dim, IAutoMovieModelLimit<Dim>>> = {
    diameter: posLimit("The round rim is the widest part of the bowl."),
    depth: posLimit("The wall rises from the floor to the rim."),
    floorDiameter: posLimit("The flat cooking floor is narrower than the rim."),
    wallThickness: posLimit("The pan wall and floor have one positive thickness."),
    handleLength: posLimit("The long handle reaches beyond the pan wall."),
    handleRise: { minimum: 0, maximum: null, unit: "m", source: "The long handle rises from its root on the wall." },
    handleWidth: posLimit("The handle bar has a positive width."),
    handleThickness: posLimit("The handle bar has a positive thickness."),
    mass: posLimit("The whole pan has a positive mass.", "kg"),
    ...(params.helperHandle !== undefined
      ? {
          helperHandleLength: posLimit("The helper loop reaches beyond the pan wall."),
          helperHandleWidth: posLimit("The helper loop has a positive clear width."),
          helperHandleThickness: posLimit("The helper loop wire has a positive diameter."),
        }
      : {}),
  };
  const constraints: IAutoMovieModelConstraint<Dim>[] = [
    {
      terms: { diameter: 1, floorDiameter: -1, wallThickness: -2 },
      minimum: 0,
      reason: "The sloped wall widens from the floor's outer edge to the rim.",
    },
    ...(build.hold === undefined
      ? []
      : [
          {
            terms: { handleLength: 1 - build.tang },
            minimum: build.hold,
            reason: "A whole hand fits on the handle beyond its tang.",
          },
        ]),
    ...(params.helperHandle !== undefined
      ? [
          {
            terms: { helperHandleLength: 1, helperHandleWidth: -0.5 },
            minimum: 0,
            reason: "The helper loop reaches at least the radius of its rounded end.",
          },
          {
            terms: { diameter: 1, helperHandleWidth: -1, helperHandleThickness: -1 },
            minimum: 0,
            open: "minimum" as const,
            reason: "The helper loop fits across the pan's wall.",
          },
        ]
      : []),
  ];
  const bindings: Partial<Record<Dim, Measure>> = {
    diameter,
    depth,
    floorDiameter,
    wallThickness: wall,
    handleLength,
    handleRise,
    handleWidth,
    handleThickness,
    mass: totalKg ?? reference.mass,
    ...(params.helperHandle !== undefined
      ? {
          helperHandleLength: params.helperHandle.length,
          helperHandleWidth: params.helperHandle.width,
          helperHandleThickness: params.helperHandle.thickness,
        }
      : {}),
  };
  const drawn = AutoMovieArchetypePart.use(inner, {
    draw: {
      family: "fryingPan",
      units,
      limits,
      constraints,
      unseeded: "midpoint",
    },
    bindings,
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn },
    joins: {},
    ports: { base: AutoMovieArchetypePart.ref("drawn", "base") },
    sites: Object.fromEntries(
      Object.keys(sites).map((name) => [name, AutoMovieArchetypePart.ref("drawn", name)]),
    ),
  });
}
