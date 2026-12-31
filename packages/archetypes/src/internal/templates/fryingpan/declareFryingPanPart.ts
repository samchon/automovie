import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeFryingPan } from "../../../templates/props/AutoMovieArchetypeFryingPan";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

function matter(kind: AutoMovieArchetypeMatter.Kind, allocated: boolean, color: string) {
  const base = allocated ? AutoMovieArchetypeMatter.shared(kind) : AutoMovieArchetypeMatter.weighed(kind);
  return { ...base, color };
}

/** A skillet formed from a public turned vessel, straight handle and optional helper bar. */
export function declareFryingPanPart(
  params: AutoMovieArchetypeFryingPan.IPartParams,
  reference: typeof AutoMovieArchetypeFryingPan.REFERENCE,
  stock: AutoMovieArchetypeFryingPan.IBuild,
  colors: typeof AutoMovieArchetypeFryingPan.COLORS,
): IAutoMoviePartAssembly {
  const diameter: Measure = params.diameter ?? reference.diameter;
  const depth: Measure = params.depth ?? reference.depth;
  const floorDiameter: Measure = params.floorDiameter ?? reference.floorDiameter;
  const wall: Measure = params.wallThickness ?? reference.wallThickness;
  const handleLength: Measure = params.handleLength ?? reference.handleLength;
  const handleRise: Measure = params.handleRise ?? reference.handleRise;
  const handleWidth: Measure = params.handleWidth ?? reference.handleWidth;
  const handleThickness: Measure = params.handleThickness ?? reference.handleThickness;
  const authored = params.diameter !== undefined || params.depth !== undefined ||
    params.floorDiameter !== undefined || params.wallThickness !== undefined ||
    params.handleLength !== undefined || params.handleRise !== undefined ||
    params.handleWidth !== undefined || params.handleThickness !== undefined ||
    params.matter !== undefined || params.helperHandle !== undefined;
  const allocated = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : reference.mass);
  const palette = { ...colors, ...params.colors };
  const panKind: AutoMovieArchetypeMatter.Kind = params.matter ?? "aluminium";
  const rim = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const foot = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, floorDiameter]), wall]);
  const rootY = AutoMovieArchetypeMeasure.product([stock.root, depth]);
  const reachEnd = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, diameter]), handleLength]);
  const rimInner = AutoMovieArchetypeMeasure.difference(rim, wall);
  const handleMidY = AutoMovieArchetypeMeasure.sum([rootY, AutoMovieArchetypeMeasure.product([0.5, handleRise])]);
  const handleMidZ = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([rimInner, reachEnd])]);
  const handleLengthActual = AutoMovieArchetypeMeasure.sum([reachEnd, AutoMovieArchetypeMeasure.difference(0, rimInner)]);
  const handleRadius = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.least([handleWidth, handleThickness])]);
  const vessel = AutoMovieArchetypeTurned.vessel({
    matter: matter(panKind, allocated, palette.pan),
    stations: [{ y: 0, radius: foot }, { y: depth, radius: rim }],
    wall,
    floor: wall,
  });
  const handle: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBar.between({
      matter: matter("wood", allocated, palette.handle),
      from: [0, rootY, rimInner],
      to: [0, AutoMovieArchetypeMeasure.sum([rootY, handleRise]), reachEnd],
      radius: handleRadius,
    }),
    sites: {
      grip: {
        frame: { type: "facing", xyz: [0, handleMidY, handleMidZ], out: [0, 1, 0], along: [0, 0, 1] },
        surface: { type: "span", length: handleLengthActual, radius: handleRadius },
        material: "wood",
      },
    },
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    rig: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    })),
    pan: AutoMovieArchetypePart.use(vessel),
    handle: AutoMovieArchetypePart.use(handle),
  };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {
    pan: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("pan", "base")),
    handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("handle", "base")),
  };
  const sites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {
    grip: AutoMovieArchetypePart.ref("handle", "grip"),
    inside: AutoMovieArchetypePart.ref("pan", "inside"),
    edge: AutoMovieArchetypePart.ref("pan", "edge"),
    mouth: AutoMovieArchetypePart.ref("pan", "mouth"),
    rest: AutoMovieArchetypePart.ref("pan", "rest"),
  };
  if (params.helperHandle !== undefined) {
    const helper = params.helperHandle;
    const length: Measure = helper.length;
    const thickness: Measure = helper.thickness;
    const width: Measure = helper.width;
    const helperY = AutoMovieArchetypeMeasure.product([stock.helper, depth]);
    const helperRadius = AutoMovieArchetypeMeasure.product([0.5, thickness]);
    const helperStart = AutoMovieArchetypeMeasure.product([-1, rim]);
    const helperEnd = AutoMovieArchetypeMeasure.difference(helperStart, length);
    const helperMid = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([helperStart, helperEnd])]);
    const helperLeaf: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBar.between({
        matter: matter("steel", allocated, palette.fitting),
        from: [0, helperY, helperStart],
        to: [0, helperY, helperEnd],
        radius: helperRadius,
      }),
      sites: {
        helperGrip: {
          frame: { type: "facing", xyz: [0, helperY, helperMid], out: [0, 1, 0], along: [1, 0, 0] },
          surface: { type: "span", length: width, radius: helperRadius },
          material: "steel",
        },
      },
    };
    uses.helper = AutoMovieArchetypePart.use(helperLeaf);
    joins.helper = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("helper", "base"));
    sites.helperGrip = AutoMovieArchetypePart.ref("helper", "helperGrip");
  }
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites,
  });
}
