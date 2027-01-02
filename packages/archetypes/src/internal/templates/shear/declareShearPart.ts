import type { IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartPort, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeShear } from "../../../templates/props/tool/AutoMovieArchetypeShear";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Two blades and two handles on one screw. */
export function declareShearPart(params: AutoMovieArchetypeShear.IParams): IAutoMoviePartAssembly {
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const get = (value: M | undefined, fallback: number): M => value ?? fallback;
  const bladeLength = get(params.bladeLength, 0.07);
  const bladeWidth = get(params.bladeWidth, 0.015);
  const thickness = get(params.thickness, 0.003);
  const shankLength = get(params.shankLength, 0.06);
  const handleOffset = get(params.handleOffset, 0.02);
  const ringBore = get(params.ringBore, 0.02);
  const rimWidth = get(params.rimWidth, 0.004);
  const rimHeight = params.rimHeight;
  const overlap = params.overlap;
  const screw = params.screw;
  const handSign: 1 | -1 = params.handedness === "left" ? -1 : 1;
  const opening = get(params.opening, 30);
  const allocated = params.kg !== undefined;
  const matter = (material: string) => ({
    material,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: material === "steel" ? 7850 : 1200 },
  });
  const bladeMaterial = params.bladeMatter ?? "steel";
  const handleMaterial = params.handleMatter ?? "steel";
  const ringRadius = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([ringBore, AutoMovieArchetypeMeasure.product([2, rimWidth])])]);
  const ringTube =
    rimHeight === undefined
      ? AutoMovieArchetypeMeasure.product([0.5, rimWidth])
      : AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.least([rimWidth, rimHeight])]);
  const zRing = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.product([-1, shankLength]),
    ringRadius,
  );
  const xRing = AutoMovieArchetypeMeasure.product([handSign, AutoMovieArchetypeMeasure.sum([handleOffset, ringRadius])]);
  const halfBlade = AutoMovieArchetypeMeasure.product([0.5, bladeLength]);
  const bladeCenterZ =
    overlap === undefined
      ? halfBlade
      : AutoMovieArchetypeMeasure.difference(halfBlade, AutoMovieArchetypeMeasure.product([0.5, overlap]));
  const bladeLeaf = (): IAutoMoviePartLeaf => AutoMovieArchetypePart.leaf({
    element: { ...matter(bladeMaterial), shape: { type: "box", width: bladeWidth, height: thickness, depth: bladeLength } },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  const ringLeaf = (): IAutoMoviePartLeaf => AutoMovieArchetypeTurned.torus({
    matter: matter(handleMaterial),
    radius: ringRadius,
    tube: ringTube,
  });
  const shankLeaf = (x: M): IAutoMoviePartLeaf => AutoMovieArchetypeBar.between({
    matter: matter(handleMaterial),
    from: [0, 0, 0],
    to: [x, 0, zRing],
    radius: AutoMovieArchetypeMeasure.product([0.25, rimWidth]),
  });
  const useOf = (part: IAutoMoviePart | IAutoMoviePartUse): IAutoMoviePartUse => {
    if (!("part" in part)) return AutoMovieArchetypePart.use(part, { slot: { demand: { mount: "base" } } });
    const { part: inner, ...rest } = part;
    return AutoMovieArchetypePart.use(inner, { ...rest, slot: { demand: { mount: "base" } } });
  };
  const upperFrame = AutoMovieArchetypePart.frame({
    base: { frame: identity, accepts: "both" },
    bladeMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, bladeCenterZ], []), accepts: "support" },
    ringMount: { frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([-1, xRing]), 0, zRing], []), accepts: "support" },
    shankMount: { frame: identity, accepts: "support" },
    thumbRing: { frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([-1, xRing]), 0, zRing], []), accepts: "both" },
  }, {
    thumbRing: AutoMovieArchetypeContact.round({
      frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([-1, xRing]), 0, zRing], []),
      radius: ringRadius,
      thickness: rimWidth,
    }),
  });
  const upperUnit = AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(upperFrame),
      blade: params.upperBlade === undefined ? AutoMovieArchetypePart.use(bladeLeaf()) : useOf(params.upperBlade),
      ring: params.thumbHandle === undefined ? AutoMovieArchetypePart.use(ringLeaf()) : useOf(params.thumbHandle),
      shank: AutoMovieArchetypePart.use(shankLeaf(AutoMovieArchetypeMeasure.product([-1, xRing]))),
    },
    joins: {
      blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base")),
      ring: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "ringMount"), AutoMovieArchetypePart.ref("ring", "base")),
      shank: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shankMount"), AutoMovieArchetypePart.ref("shank", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), thumbRing: AutoMovieArchetypePart.ref("frame", "thumbRing") },
    sites: { thumbRing: AutoMovieArchetypePart.ref("frame", "thumbRing") },
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    pivotMount: { frame: identity, accepts: "support" },
    bladeMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, bladeCenterZ], []), accepts: "support" },
    ringMount: { frame: AutoMovieArchetypeLocalFrame.turns([xRing, 0, zRing], []), accepts: "support" },
    shankMount: { frame: identity, accepts: "support" },
    fingerRing: { frame: AutoMovieArchetypeLocalFrame.turns([xRing, 0, zRing], []), accepts: "both" },
    cutEdge: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, halfBlade], []), accepts: "both" },
    tip: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, bladeLength], []), accepts: "both" },
  };
  const root = AutoMovieArchetypePart.frame(ports, {
    fingerRing: AutoMovieArchetypeContact.round({
      frame: AutoMovieArchetypeLocalFrame.turns([xRing, 0, zRing], []),
      radius: ringRadius,
      thickness: rimWidth,
    }),
    cutEdge: AutoMovieArchetypeContact.edge({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, halfBlade], [0, 1, 0], [0, 0, 1]),
      length: bladeLength,
    }),
    tip: AutoMovieArchetypeContact.tip({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, bladeLength], []),
    }),
  });
  const screwLeaf: IAutoMoviePartLeaf | undefined =
    screw === undefined
      ? undefined
      : AutoMovieArchetypeTurned.solid({
          matter: { material: bladeMaterial, weight: { type: "drawing" } },
          stations: [
            { y: AutoMovieArchetypeMeasure.product([-0.5, thickness]), radius: AutoMovieArchetypeMeasure.product([0.5, screw]) },
            { y: AutoMovieArchetypeMeasure.product([0.5, thickness]), radius: AutoMovieArchetypeMeasure.product([0.5, screw]) },
          ],
        });
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      blade: params.lowerBlade === undefined ? AutoMovieArchetypePart.use(bladeLeaf()) : useOf(params.lowerBlade),
      ring: params.fingerHandle === undefined ? AutoMovieArchetypePart.use(ringLeaf()) : useOf(params.fingerHandle),
      shank: AutoMovieArchetypePart.use(shankLeaf(xRing)),
      ...(screwLeaf === undefined ? {} : { screw: AutoMovieArchetypePart.use(screwLeaf) }),
      upper: AutoMovieArchetypePart.use(upperUnit),
    },
    joins: {
      blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base")),
      ring: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "ringMount"), AutoMovieArchetypePart.ref("ring", "base")),
      shank: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "shankMount"), AutoMovieArchetypePart.ref("shank", "base")),
      ...(screwLeaf === undefined
        ? {}
        : { screw: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "pivotMount"), AutoMovieArchetypePart.ref("screw", "base")) }),
      pivot: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("root", "pivotMount"),
        AutoMovieArchetypePart.ref("upper", "base"),
        [0, opening],
      ),
    },
    controls: { pivot: { joint: "pivot" } },
    ports: {
      base: AutoMovieArchetypePart.ref("root", "base"),
      fingerRing: AutoMovieArchetypePart.ref("root", "fingerRing"),
      thumbRing: AutoMovieArchetypePart.ref("upper", "thumbRing"),
      cutEdge: AutoMovieArchetypePart.ref("root", "cutEdge"),
      tip: AutoMovieArchetypePart.ref("root", "tip"),
    },
    sites: {
      fingerRing: AutoMovieArchetypePart.ref("root", "fingerRing"),
      thumbRing: AutoMovieArchetypePart.ref("upper", "thumbRing"),
      cutEdge: AutoMovieArchetypePart.ref("root", "cutEdge"),
      tip: AutoMovieArchetypePart.ref("root", "tip"),
    },
    ...(params.kg === undefined ? {} : { totalKg: params.kg }),
  });
}
