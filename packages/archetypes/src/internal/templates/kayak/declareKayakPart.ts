import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { IKayakPartInput } from "./IKayakPartInput";
import { KAYAK_BANDS } from "./KAYAK_BANDS";
import { KAYAK_BUILD } from "./KAYAK_BUILD";
import { KAYAK_COLORS } from "./KAYAK_COLORS";
import { KAYAK_REFERENCE } from "./KAYAK_REFERENCE";
import type { KayakColored } from "./KayakColored";
import type { KayakDimension } from "./KayakDimension";

type E = IAutoMovieModelDeclaration.IExpression<string>;

type Pt = readonly [E, E, E];

const sum = (...t: readonly E[]): E =>
  t.length === 0 ? 0 : t.length === 1 ? t[0]! : AutoMovieArchetypeMeasure.sum([t[0]!, t[1]!, ...t.slice(2)]);

const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);

const prod = (...f: readonly E[]): E =>
  f.length === 0 ? 1 : f.length === 1 ? f[0]! : AutoMovieArchetypeMeasure.product([f[0]!, f[1]!, ...f.slice(2)]);

const half = (v: E): E => prod(0.5, v);

const neg = (v: E): E => prod(-1, v);

const idFrame = (xyz: Pt = [0, 0, 0]) => AutoMovieArchetypeLocalFrame.turns(xyz, []);

const anchor = (xyz: Pt) => ({ part: null, offset: { x: xyz[0], y: xyz[1], z: xyz[2] } });

/** Declare a kayak floating at its waterline with bow toward `+Z`, cockpit coaming, seat and sliding footbraces. */
export function declareKayakPart(params: IKayakPartInput = {}): IAutoMoviePartAssembly {
  const { build, colors: colorOverrides, drawings, ...stated } = params;
  const { aft, back, bow, brace, cockpit, fore, section, stern } = { ...KAYAK_BUILD, ...build };
  const colors: Readonly<Record<KayakColored, string>> = { ...KAYAK_COLORS, ...colorOverrides };
  const beam: E = stated.beam ?? KAYAK_BANDS.beam!.value;
  const s = (k: KayakDimension): E => {
    if (stated[k] !== undefined) return stated[k]!;
    if (k === "seatWidth") return prod(0.51, beam);
    if (k === "footSpacing") return prod(0.325, beam);
    const band = KAYAK_BANDS[k];
    if (band !== undefined) return band.value;
    return KAYAK_REFERENCE[k] ?? 0;
  };

  const length = s("length");
  const depth = s("depth");
  const draft = s("draft");
  const wall = s("wall");
  const coaming = s("coaming");
  const cockpitLength = s("cockpitLength");
  const cockpitWidth = s("cockpitWidth");
  const seatWidth = s("seatWidth");
  const seatDepth = s("seatDepth");
  const seatHeight = s("seatHeight");
  const seatAstern = s("seatAstern");
  const backHeight = s("backHeight");
  const footAhead = s("footAhead");
  const footHeight = s("footHeight");
  const footSpacing = s("footSpacing");
  const footTravel = s("footTravel");
  const plateWidth = s("plateWidth");
  const plateHeight = s("plateHeight");
  const plateTilt = s("plateTilt");
  const mass = s("mass");

  const bottom = neg(draft);
  const rim = diff(depth, draft);
  const under = diff(rim, wall);
  const opening = half(cockpitWidth);
  const end = (share: E): E => prod(0.5, share, length);
  const mid = (share: E): E => prod(0.5, share, cockpitLength);

  const stations: readonly (readonly [E, E, E, E])[] = [
    [end(-1), stern.half, diff(rim, stern.high), 0],
    [end(neg(aft.along)), prod(aft.half, beam), prod(aft.keel, bottom), 0],
    [mid(-1), prod(cockpit.aft, beam), bottom, 0],
    [mid(neg(cockpit.straight)), half(beam), bottom, opening],
    [mid(cockpit.straight), half(beam), bottom, opening],
    [mid(1), prod(cockpit.fore, beam), bottom, 0],
    [end(fore.along), prod(fore.half, beam), prod(fore.keel, bottom), 0],
    [end(1), bow.half, diff(rim, bow.high), 0],
  ];

  const hullM = { ...AutoMovieArchetypeMatter.shared("polyethylene"), color: colors.hull, weight: { type: "allocated" as const } };
  const fitM = { ...AutoMovieArchetypeMatter.shared("polyethylene"), color: colors.fittings, weight: { type: "allocated" as const } };

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {
    body: { base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
  };
  const frameSites: Record<string, Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>>> = { body: {} };
  const pubSites: Record<string, IAutoMoviePartAssembly.IRef> = {};
  const pubPorts: Record<string, IAutoMoviePartAssembly.IRef> = { base: AutoMovieArchetypePart.ref("body", "base") };

  const addLeaf = (owner: string, key: string, shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>, matter: AutoMovieArchetypeMatter.Matter, frame = idFrame()) => {
    const id = `${owner}-${key}`;
    frames[owner]![id] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    uses[id] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...matter, shape },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        ...(drawings?.[id] === undefined ? {} : { drawing: drawings[id] }),
      }),
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, id), AutoMovieArchetypePart.ref(id, "origin"));
  };

  // Lofted hull wall + left/right decks.
  const wallStations = (mult: E, yAdd: E) =>
    stations.map(([z, hw, keel]) => {
      const r = prod(mult, hw);
      const chine = prod(section.chine, sum(keel, rim));
      const pts: readonly (readonly [E, E])[] = [
        [prod(section.rim, r), rim],
        [r, sum(chine, yAdd)],
        [prod(section.flat, r), sum(keel, yAdd)],
        [neg(prod(section.flat, r)), sum(keel, yAdd)],
        [neg(r), sum(chine, yAdd)],
        [neg(prod(section.rim, r)), rim],
      ];
      return pts.map(([px, py]) => ({ x: px, y: py, z }));
    });
  addLeaf("body", "side", { type: "loft", closed: false, outer: wallStations(1, 0), inner: wallStations(section.inner, wall) }, hullM);
  for (const [sideName, sign] of [["leftDeck", 1], ["rightDeck", -1]] as const) {
    addLeaf(
      "body",
      sideName,
      {
        type: "loft",
        outer: stations.map(([z, hw, , open]) => {
          const x0 = prod(sign, section.rim, section.inner, hw);
          const x1 = prod(sign, open);
          return [
            { x: x0, y: under, z },
            { x: x1, y: under, z },
            { x: x1, y: rim, z },
            { x: x0, y: rim, z },
          ];
        }),
      },
      hullM,
    );
  }

  addLeaf("body", "coaming", {
    type: "path",
    radius: half(coaming),
    closed: true,
    points: [
      { x: 0, y: rim, z: mid(-1) },
      { x: opening, y: rim, z: mid(neg(cockpit.straight)) },
      { x: opening, y: rim, z: mid(cockpit.straight) },
      { x: 0, y: rim, z: mid(1) },
      { x: neg(opening), y: rim, z: mid(cockpit.straight) },
      { x: neg(opening), y: rim, z: mid(neg(cockpit.straight)) },
    ],
  }, fitM);

  const seatY = sum(bottom, seatHeight);
  const hind = diff(neg(seatAstern), half(seatDepth));
  const fullBack = sum(backHeight, back.sunk);
  addLeaf("body", "seatPan", { type: "box", width: seatWidth, height: diff(seatY, sum(bottom, wall)), depth: seatDepth }, fitM, idFrame([0, half(sum(bottom, wall, seatY)), sum(hind, half(seatDepth))]));
  addLeaf("body", "seatBack", { type: "box", width: prod(back.wide, seatWidth), height: fullBack, depth: back.thick }, fitM, AutoMovieArchetypeLocalFrame.turns([0, sum(diff(seatY, back.sunk), half(fullBack)), diff(neg(seatAstern), prod(back.behind, seatDepth))], [{ axis: "x", degrees: neg(back.recline) }]));

  frameSites.body!.seat = AutoMovieArchetypeContact.seat({ frame: idFrame([0, seatY, sum(hind, seatDepth)]), width: seatWidth, depth: seatDepth });
  frames.body!.seat = AutoMovieArchetypeLocalFrame.port(idFrame([0, seatY, sum(hind, seatDepth)]), "both");
  pubSites.seat = AutoMovieArchetypePart.ref("body", "seat");
  pubPorts.seat = AutoMovieArchetypePart.ref("body", "seat");

  // Sliding footbraces on rails.
  const level = sum(bottom, footHeight);
  const track = prod(0.34, beam);
  const reach = sum(footTravel, brace.spare);
  for (const [name, sign] of [["left", 1], ["right", -1]] as const) {
    addLeaf("body", `${name}FootRail`, { type: "strut", from: anchor([prod(sign, track), level, diff(footAhead, reach)]), to: anchor([prod(sign, track), level, sum(footAhead, reach)]), radius: half(brace.rail) }, fitM);
    const slideName = `${name}FootSlide`;
    const sFrame = AutoMovieArchetypeLocalFrame.facing([prod(sign, track), level, footAhead], [0, 0, 1]);
    frames.body![`${slideName}Pivot`] = AutoMovieArchetypeLocalFrame.port(sFrame, "support");
    frames[slideName] = { root: AutoMovieArchetypeLocalFrame.port(sFrame, "base") };
    const fx = prod(0.5, sign, footSpacing);
    const plateFrame = AutoMovieArchetypeLocalFrame.turns([fx, level, footAhead], [{ axis: "x", degrees: neg(plateTilt) }]);
    addLeaf(slideName, "plate", { type: "box", width: plateWidth, height: brace.thick, depth: plateHeight }, fitM, plateFrame);
    addLeaf(slideName, "arm", { type: "strut", from: anchor([fx, level, footAhead]), to: anchor([prod(sign, track), level, footAhead]), radius: half(brace.rail) }, fitM);
    const footSite = AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([fx, sum(level, half(brace.thick)), footAhead], [0, 1, 0], [0, 0, 1]), width: plateHeight, depth: plateWidth });
    frameSites[slideName] = { [`${name}Foot`]: footSite };
    frames[slideName]![`${name}Foot`] = AutoMovieArchetypeLocalFrame.port(footSite.frame, "both");
    pubSites[`${name}Foot`] = AutoMovieArchetypePart.ref(slideName, `${name}Foot`);
    pubPorts[`${name}Foot`] = AutoMovieArchetypePart.ref(slideName, `${name}Foot`);
    joins[slideName] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", `${slideName}Pivot`), AutoMovieArchetypePart.ref(slideName, "root"), [neg(footTravel), footTravel], { home: 0 });
  }

  for (const m of Object.keys(frames)) uses[m] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(frames[m]!, frameSites[m]));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: pubPorts,
    sites: pubSites,
    controls: { leftFootSlide: { joint: "leftFootSlide" }, rightFootSlide: { joint: "rightFootSlide" } },
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "leftRight",
          across: "x",
          pairs: [["leftFootSlide", "rightFootSlide"], ["leftFoot", "rightFoot"]],
        }),
      ],
    },
    totalKg: mass,
  });
}
