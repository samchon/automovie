import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import {
  type E,
  type Matter,
  type Pt,
  type Site,
  diff,
  facingFrame,
  half,
  identityFrame,
  mkPort,
  neg,
  prod,
  sharedMatter,
  slabAlongLeaf,
  sum,
  tapering,
} from "./boatHelpers";
import type { BoatColored, BoatPartDimension, IBoatForm, IBoatSeat } from "./types";

/** Build an open hull with upright sides over a flat bottom, rails, floorboards and seats. */
export function declareBoatHullPart(
  { stern: end, rowing }: IBoatForm,
  seats: readonly IBoatSeat[],
  size: Readonly<Record<BoatPartDimension, E>>,
  colors: Readonly<Record<BoatColored, string>>,
  drawings: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>> | undefined,
  count: number,
): IAutoMoviePartAssembly {
  const { beam, length, depth, post, plank, rail, ledge, bottomBoard, floorBoard } = size;
  const sharp = end === "sharp";
  const shell = rowing === "paddles" ? "epoxyGlassFibre" : "pine";
  const keel = neg(size.draft);
  const gunwale = sum(keel, depth);
  const rise = sharp ? size.endHeight : depth;
  const tip = sum(keel, rise);
  const portHalf = half(beam);
  const bow = half(length);
  const aft = neg(bow);
  const quarter = half(size.parallel);
  const stem = half(post);
  const breadth = sharp ? post : prod(size.transomWidth, beam);
  const sternHalf = half(breadth);

  const plan: readonly (readonly [E, E, E])[] = [
    [aft, sternHalf, tip],
    [neg(quarter), portHalf, gunwale],
    [quarter, portHalf, gunwale],
    [bow, stem, tip],
  ];

  const room = (z: E): E =>
    diff(
      AutoMovieArchetypeMeasure.least([
        portHalf,
        AutoMovieArchetypeMeasure.least([
          tapering(z, [quarter, portHalf], [bow, stem]),
          tapering(z, [neg(quarter), portHalf], [aft, sternHalf]),
        ]),
      ]),
      half(plank),
    );

  const seatY: E = rowing === "paddles"
    ? sum(keel, size.seatHeight)
    : rowing === "sweeps"
      ? diff(gunwale, size.thwartBelow)
      : diff(sum(gunwale, size.lock), size.lockOverSeat);

  const floorW = prod(size.floorWidth, beam);
  const floorL = prod(size.floorLength, length);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const framePorts: Record<string, import("@automovie/interface").IAutoMoviePartPort> = {
    base: mkPort(identityFrame(), "both"),
  };
  const frameSites: Record<string, Site> = {
    inside: AutoMovieArchetypeContact.pad({
      frame: facingFrame([0, sum(keel, bottomBoard, floorBoard), 0], "+y"),
      width: floorW,
      depth: floorL,
    }),
    gunwale: AutoMovieArchetypeContact.grip({
      frame: facingFrame([portHalf, gunwale, 0], "+y", "+z"),
      length: size.parallel,
      radius: half(rail),
    }),
    bow: AutoMovieArchetypeContact.edge({
      frame: facingFrame([0, tip, diff(bow, half(ledge))], "+y", "+z"),
      length: ledge,
    }),
    stern: sharp
      ? AutoMovieArchetypeContact.edge({ frame: facingFrame([0, tip, sum(aft, half(ledge))], "+y", "+z"), length: ledge })
      : AutoMovieArchetypeContact.edge({ frame: facingFrame([0, tip, aft], "+y"), length: breadth }),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    inside: AutoMovieArchetypePart.ref("body", "inside"),
    gunwale: AutoMovieArchetypePart.ref("body", "gunwale"),
    bow: AutoMovieArchetypePart.ref("body", "bow"),
    stern: AutoMovieArchetypePart.ref("body", "stern"),
  };

  const attachLeaf = (name: string, center: Pt, leaf: IAutoMoviePartLeaf): void => {
    const draw = drawings?.[`body-${name}`];
    framePorts[`m_${name}`] = mkPort(identityFrame(center), "support");
    uses[name] = AutoMovieArchetypePart.use(draw === undefined ? leaf : { ...leaf, drawing: draw });
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `m_${name}`),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };

  const boxLeaf = (w: E, h: E, d: E, m: Matter): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...m, shape: { type: "box", width: w, height: h, depth: d } },
      ports: { base: mkPort(identityFrame()) },
    });

  attachLeaf("stem", [0, sum(keel, half(rise)), bow], boxLeaf(post, rise, post, sharedMatter(shell, colors.hull)));
  attachLeaf(
    sharp ? "sternpost" : "transom",
    [0, sum(keel, half(rise)), aft],
    boxLeaf(breadth, rise, sharp ? post : size.transomBoard, sharedMatter(shell, colors.hull)),
  );
  attachLeaf(
    "bottom",
    [0, 0, 0],
    slabAlongLeaf(shell, colors.hull, plan.map(([z, h]) => ({ z, x: [neg(h), h], y: [keel, sum(keel, bottomBoard)] }))),
  );
  attachLeaf(
    "floor",
    [0, sum(keel, bottomBoard, half(floorBoard)), 0],
    boxLeaf(floorW, floorBoard, floorL, sharedMatter("pine", colors.wood)),
  );

  const anchorOf = (pt: Pt): IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMovieModelAnchor, string> => ({
    part: null,
    offset: { x: pt[0], y: pt[1], z: pt[2] },
  });
  const strutOf = (from: Pt, to: Pt, radius: E, m: Matter): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...m, shape: { type: "strut", from: anchorOf(from), to: anchorOf(to), radius } },
      ports: { base: mkPort(identityFrame()) },
    });
  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    attachLeaf(
      `${side}Side`,
      [0, 0, 0],
      slabAlongLeaf(shell, colors.hull, plan.map(([z, h, t]) => ({
        z,
        x: [prod(sign, diff(h, half(plank))), prod(sign, sum(h, half(plank)))],
        y: [keel, t],
      }))),
    );
    for (const [run, rName] of ["SternRail", "Rail", "BowRail"].entries()) {
      const [from, to] = [plan[run]!, plan[run + 1]!].map(([z, h, t]): Pt => [prod(sign, h), t, z]);
      attachLeaf(`${side}${rName}`, [0, 0, 0], strutOf(from!, to!, half(rail), sharedMatter("ash", colors.wood)));
    }
  }

  const groups: IAutoMoviePartAssembly.IGroup[] = [];
  if (rowing === "sweeps") {
    const seatSpec = seats[0]!;
    const back = sum(seatSpec.edge, prod(seatSpec.faces === "bow" ? -1 : 1, size.thwartDepth));
    const width = prod(2, AutoMovieArchetypeMeasure.least([room(seatSpec.edge), room(back)]));
    const leaf = slabAlongLeaf("pine", colors.wood, [seatSpec.edge, back].map((z) => ({
      z,
      x: [neg(room(z)), room(z)],
      y: [diff(seatY, size.seatBoard), seatY],
    })));
    groups.push({
      index: "bench",
      count: { name: "thwarts", value: count, least: 1, reason: "A crew with sweeps sits on a thwart." },
      each: {
        uses: {
          [seatSpec.name]: AutoMovieArchetypePart.use({
            ...leaf,
            sites: {
              [seatSpec.name]: AutoMovieArchetypeContact.seat({
                frame: seatSpec.faces === "bow"
                  ? identityFrame([0, seatY, seatSpec.edge])
                  : AutoMovieArchetypeLocalFrame.facing([0, seatY, seatSpec.edge], [0, 1, 0], [-1, 0, 0]),
                width,
                depth: size.thwartDepth,
              }),
            },
          }),
        },
        joins: {
          [seatSpec.name]: AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref("body", "base"),
            AutoMovieArchetypePart.ref(seatSpec.name, "base"),
          ),
        },
        sites: { [seatSpec.name]: AutoMovieArchetypePart.ref(seatSpec.name, seatSpec.name) },
      },
    });
  } else {
    for (const { name, edge, faces } of seats) {
      const back = sum(edge, prod(faces === "bow" ? -1 : 1, size.thwartDepth));
      const width = prod(2, AutoMovieArchetypeMeasure.least([room(edge), room(back)]));
      attachLeaf(name, [0, 0, 0], slabAlongLeaf("pine", colors.wood, [edge, back].map((z) => ({
        z,
        x: [neg(room(z)), room(z)],
        y: [diff(seatY, size.seatBoard), seatY],
      }))));
      frameSites[name] = AutoMovieArchetypeContact.seat({
        frame: faces === "bow"
          ? identityFrame([0, seatY, edge])
          : AutoMovieArchetypeLocalFrame.facing([0, seatY, edge], [0, 1, 0], [-1, 0, 0]),
        width,
        depth: size.thwartDepth,
      });
      sites[name] = AutoMovieArchetypePart.ref("body", name);
    }
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, frameSites));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("body", "base") },
    sites,
    totalKg: size.mass,
    ...(groups.length === 0 ? {} : { groups }),
  });
}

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
  const oarMatter = sharedMatter("spruce", colors.oar);
  const bladeMatter = sharedMatter("spruce", colors.blade);
  const lockMatter = sharedMatter("steel", colors.oarlock);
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
    base: mkPort(identityFrame(), "base"),
    dipPivot: mkPort(facingFrame([0, 0, 0], side > 0 ? "+z" : "-z", side > 0 ? "+x" : "-x"), "support"),
  }));
  joins[names.sweep] = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("body", `j_${names.sweep}`),
    AutoMovieArchetypePart.ref(names.sweep, "base"),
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
    base: mkPort(identityFrame(), "base"),
    featherPivot: mkPort(AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "z", degrees: down }]), "support"),
    loomPort: mkPort(AutoMovieArchetypeLocalFrame.turns([prod(side, sum(loomStart, half(loomLen))), 0, 0], [{ axis: "z", degrees: down }]), "support"),
    gripPort: mkPort(AutoMovieArchetypeLocalFrame.turns([prod(side, sum(neg(size.oarInboard), half(size.gripLength))), 0, 0], [{ axis: "z", degrees: down }]), "support"),
  }, {
    [names.grip]: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.turns([prod(side, diff(half(size.gripLength), size.oarInboard)), 0, 0], [{ axis: "z", degrees: down }]),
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
    base: mkPort(identityFrame(), "base"),
    bladePort: mkPort(identityFrame([prod(side, diff(outboard, half(size.bladeLength))), 0, 0]), "support"),
  }, {
    [names.tip]: AutoMovieArchetypeContact.pad({
      frame: facingFrame([prod(side, outboard), 0, 0], side > 0 ? "+x" : "-x"),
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
