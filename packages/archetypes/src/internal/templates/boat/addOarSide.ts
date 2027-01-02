import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { BoatColored } from "./BoatColored";
import type { BoatPartDimension } from "./BoatPartDimension";
import type { E } from "./E";
import type { Matter } from "./Matter";
import type { Pt } from "./Pt";
import { diff } from "./diff";
import { facingFrame } from "./facingFrame";
import { half } from "./half";
import { identityFrame } from "./identityFrame";
import { mkPort } from "./mkPort";
import { neg } from "./neg";
import { prod } from "./prod";
import { sum } from "./sum";

/** Build the three-axis oar lock/lift/feather hierarchy for one side of a thwart. */
export function addOarSide(
  uses: Record<string, IAutoMoviePartUse>,
  joins: Record<string, IAutoMoviePartAssembly["joins"][string]>,
  controls: Record<string, IAutoMoviePartAssembly.Control>,
  sites: Record<string, IAutoMoviePartRef>,
  bodyPorts: Record<string, import("@automovie/interface").IAutoMoviePartPort>,
  names: Readonly<Record<"sweep" | "dip" | "feather" | "grip" | "tip", string>>,
  side: 1 | -1,
  pivot: Pt,
  size: Readonly<Record<BoatPartDimension, E>>,
  lockRise: E,
  rest: E,
  dipHigh: E,
  colors: Readonly<Record<BoatColored, string>>,
  drawings: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>> | undefined,
): void {
  const outboard = diff(size.oarLength, size.oarInboard);
  const root = diff(outboard, size.bladeLength);
  const down = prod(-side, rest);
  const around = sum(half(size.loom), size.lockBar);
  const horn = half(size.lockBar);
  const oarMatter = { ...AutoMovieArchetypeMatter.weighed("spruce"), color: colors.oar };
  const bladeMatter = { ...AutoMovieArchetypeMatter.weighed("spruce"), color: colors.blade };
  const lockMatter = { ...AutoMovieArchetypeMatter.weighed("steel"), color: colors.oarlock };
  const anchorOf = (pt: Pt): IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMovieModelAnchor, string> => ({
    part: null,
    offset: { x: pt[0], y: pt[1], z: pt[2] },
  });
  const bar = (from: Pt, to: Pt): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...lockMatter, shape: { type: "strut", from: anchorOf(from), to: anchorOf(to), radius: horn } },
      ports: { base: mkPort(identityFrame()) },
    });
  const tubeOf = (outer: E, inner: E, length: E, m: Matter): IAutoMoviePartLeaf => {
    const h = half(length);
    return AutoMovieArchetypePart.leaf({
      element: { ...m, shape: { type: "tube", stations: [{ y: neg(h), outer, inner }, { y: h, outer, inner }] } },
      ports: { base: mkPort(identityFrame()) },
    });
  };

  bodyPorts[`j_${names.sweep}`] = mkPort(facingFrame(pivot, side > 0 ? "-y" : "+y", "+z"), "support");
  uses[names.sweep] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
    base: mkPort(identityFrame(), "support"),
    sweep: mkPort(facingFrame([0, 0, 0], side > 0 ? "-y" : "+y", "+z"), "base"),
    // Tilt the entire shaft at rest, then lift about the signed transverse axis.
    dipPivot: mkPort(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [
      { axis: "z", degrees: down },
      { axis: "x", degrees: side * 90 },
    ]), "support"),
  }));
  joins[names.sweep] = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("body", `j_${names.sweep}`),
    AutoMovieArchetypePart.ref(names.sweep, "sweep"),
    [neg(size.oarSweep), size.oarSweep],
    { home: 0 },
  );
  controls[names.sweep] = { joint: names.sweep };

  const lockBars: readonly (readonly [string, IAutoMoviePartLeaf])[] = [
    ["shank", AutoMovieArchetypePart.leaf({ element: { ...lockMatter, shape: { type: "strut", from: anchorOf([0, neg(lockRise), 0]), to: anchorOf([0, neg(around), 0]), radius: half(size.lockShank) } }, ports: { base: mkPort(identityFrame()) } })],
    ["saddle", bar([0, neg(around), neg(around)], [0, neg(around), around])],
    ["aftHorn", bar([0, neg(around), neg(around)], [0, around, neg(around)])],
    ["foreHorn", bar([0, neg(around), around], [0, around, around])],
  ];
  for (const [bName, bLeaf] of lockBars) {
    const key = `${names.sweep}_${bName}`;
    const draw = drawings?.[`${names.sweep}-${bName}`];
    uses[key] = AutoMovieArchetypePart.use(draw === undefined ? bLeaf : { ...bLeaf, drawing: draw });
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(names.sweep, "base"), AutoMovieArchetypePart.ref(key, "base"));
  }

  // Dip hinge about local +Z of the lock frame.
  const loomLen = diff(sum(root, size.oarInboard), size.gripLength);
  const loomStart = diff(size.gripLength, size.oarInboard);
  uses[names.dip] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
    base: mkPort(facingFrame([0, 0, 0], side > 0 ? "+z" : "-z", "+x"), "base"),
    featherPivot: mkPort(facingFrame([0, 0, 0], side > 0 ? "+x" : "-x", "+z"), "support"),
    loomPort: mkPort(facingFrame([prod(side, sum(loomStart, half(loomLen))), 0, 0], "+x", "+z"), "support"),
    gripPort: mkPort(facingFrame([prod(side, sum(neg(size.oarInboard), half(size.gripLength))), 0, 0], "+x", "+z"), "support"),
  }, {
    [names.grip]: AutoMovieArchetypeContact.grip({
      frame: identityFrame([prod(side, diff(half(size.gripLength), size.oarInboard)), 0, 0]),
      length: size.gripLength,
      radius: half(size.gripDiameter),
    }),
  }));
  joins[names.dip] = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref(names.sweep, "dipPivot"),
    AutoMovieArchetypePart.ref(names.dip, "base"),
    [0, dipHigh],
    { home: 0 },
  );
  controls[names.dip] = { joint: names.dip };
  sites[names.grip] = AutoMovieArchetypePart.ref(names.dip, names.grip);

  const loomLeaf = tubeOf(half(size.loom), 0, loomLen, oarMatter);
  const handleLeaf = tubeOf(half(size.gripDiameter), 0, size.gripLength, oarMatter);
  uses[`${names.dip}_loom`] = AutoMovieArchetypePart.use(loomLeaf);
  joins[`${names.dip}_loom`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(names.dip, "loomPort"), AutoMovieArchetypePart.ref(`${names.dip}_loom`, "base"));
  uses[`${names.dip}_handle`] = AutoMovieArchetypePart.use(handleLeaf);
  joins[`${names.dip}_handle`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(names.dip, "gripPort"), AutoMovieArchetypePart.ref(`${names.dip}_handle`, "base"));

  // Feather hinge turning the blade about the oar shaft.
  uses[names.feather] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
    base: mkPort(facingFrame([0, 0, 0], side > 0 ? "+x" : "-x", "+z"), "base"),
    bladePort: mkPort(identityFrame([prod(side, diff(outboard, half(size.bladeLength))), 0, 0]), "support"),
  }, {
    [names.tip]: AutoMovieArchetypeContact.pad({
      frame: facingFrame([prod(side, outboard), 0, 0], side > 0 ? "+x" : "-x", "+z"),
      width: size.bladeThickness,
      depth: size.bladeWidth,
    }),
  }));
  joins[names.feather] = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref(names.dip, "featherPivot"),
    AutoMovieArchetypePart.ref(names.feather, "base"),
    [0, 90],
  );
  controls[names.feather] = { joint: names.feather };
  sites[names.tip] = AutoMovieArchetypePart.ref(names.feather, names.tip);

  const bladeLeaf = AutoMovieArchetypePart.leaf({
    element: { ...bladeMatter, shape: { type: "box", width: size.bladeLength, height: size.bladeWidth, depth: size.bladeThickness } },
    ports: { base: mkPort(identityFrame()) },
  });
  uses[`${names.feather}_blade`] = AutoMovieArchetypePart.use(bladeLeaf);
  joins[`${names.feather}_blade`] = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref(names.feather, "bladePort"),
    AutoMovieArchetypePart.ref(`${names.feather}_blade`, "base"),
  );
}
