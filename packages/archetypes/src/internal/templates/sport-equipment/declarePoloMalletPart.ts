import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";
import { SPORT_FRAMES } from "./SPORT_FRAMES";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a polo mallet as a leaned cigar head, cane shaft, wound grip, square wrist sling and optional whip bend. */
export function declarePoloMalletPart(input: {
  readonly length?: M;
  readonly headLength?: M;
  readonly headDiameter?: M;
  readonly headLean?: M;
  readonly caneDiameter?: M;
  readonly gripLength?: M;
  readonly gripDiameter?: M;
  readonly slingHeight?: M;
  readonly slingDiameter?: M;
  readonly massKg?: M;
  readonly headKg?: M;
  readonly whip?: { readonly length: M; readonly turn: M; readonly links?: number };
  readonly colors?: Readonly<Partial<Record<"head" | "cane" | "grip" | "sling", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.2192;
  const headLength = input.headLength ?? 0.21;
  const headDiameter = input.headDiameter ?? 0.045;
  const headLean = input.headLean ?? 0;
  const caneDiameter = input.caneDiameter ?? 0.014;
  const gripLength = input.gripLength ?? 0.2;
  const gripDiameter = input.gripDiameter ?? 0.025;
  const slingHeight = input.slingHeight ?? 0.12;
  const slingDiameter = input.slingDiameter ?? 0.008;
  const massKg = input.massKg ?? 0.45;
  const headKg = input.headKg ?? 0.2;
  const colors = { head: "#d9c7a0", cane: "#c8a86b", grip: "#2b2622", sling: "#4a3b2a", ...input.colors };

  const radius = AutoMovieArchetypeMeasure.product([0.5, headDiameter]);
  const straight = AutoMovieArchetypeMeasure.difference(headLength, headDiameter);
  const lifted = AutoMovieArchetypeMeasure.product([0.5, straight, AutoMovieArchetypeMeasure.sin(headLean)]);
  const axis = AutoMovieArchetypeMeasure.sum([radius, lifted]);
  const top = AutoMovieArchetypeMeasure.sum([length, lifted]);
  const held = AutoMovieArchetypeMeasure.difference(top, gripLength);
  const gripR = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const caneR = AutoMovieArchetypeMeasure.product([0.5, caneDiameter]);
  const half = AutoMovieArchetypeMeasure.product([0.5, slingHeight]);
  const behind = AutoMovieArchetypeMeasure.product([-0.5, AutoMovieArchetypeMeasure.sum([gripDiameter, slingDiameter])]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const head = AutoMovieArchetypePart.leaf({
    element: {
      material: "wood",
      color: colors.head,
      weight: { type: "measured", kg: headKg },
      shape: {
        type: "strut",
        radius,
        round: true,
        from: { part: null, offset: { y: AutoMovieArchetypeMeasure.product([-0.5, straight]) } },
        to: { part: null, offset: { y: AutoMovieArchetypeMeasure.product([0.5, straight]) } },
      },
    },
    ports: {
      base: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "z", degrees: AutoMovieArchetypeMeasure.difference(90, headLean) }]),
        "both",
      ),
    },
    drawing: SPORT_DRAWINGS.poloMalletHead,
  });
  const headSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], SPORT_FRAMES.Y_TO_NEG_Y),
  });
  const faceSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.turns([0, 0, radius], [{ axis: "z", degrees: headLean }, { axis: "x", degrees: 90 }]),
    shape: { type: "pad", width: headLength, depth: headDiameter },
  });
  const shaft = AutoMovieArchetypePart.leaf({
    element: {
      material: "wood",
      color: colors.cane,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: caneR },
          { y: AutoMovieArchetypeMeasure.difference(held, axis), outer: caneR },
        ],
      },
    },
    ports: {
      base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
      head: AutoMovieArchetypeLocalFrame.port(headSite.frame, "support"),
      face: AutoMovieArchetypeLocalFrame.port(faceSite.frame, "support"),
    },
    sites: { head: headSite, face: faceSite },
  });
  const grip = AutoMovieArchetypeTurned.solid({
    matter: { material: "rubber", color: colors.grip, weight: { type: "allocated" } },
    stations: [
      { y: 0, radius: gripR },
      { y: gripLength, radius: gripR },
    ],
    drawing: SPORT_DRAWINGS.poloMalletGrip,
  });
  const sling = AutoMovieArchetypePart.leaf({
    element: {
      material: "fabric",
      color: colors.sling,
      weight: { type: "allocated" },
      shape: {
        type: "path",
        radius: AutoMovieArchetypeMeasure.product([0.5, slingDiameter]),
        closed: true,
        points: [
          { x: 0, y: 0, z: 0 },
          { x: half, y: AutoMovieArchetypeMeasure.product([-1, half]), z: 0 },
          { x: 0, y: AutoMovieArchetypeMeasure.product([-1, slingHeight]), z: 0 },
          { x: AutoMovieArchetypeMeasure.product([-1, half]), y: AutoMovieArchetypeMeasure.product([-1, half]), z: 0 },
        ],
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });

  const gripSite = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.quaternion(
      [0, AutoMovieArchetypeMeasure.difference(top, AutoMovieArchetypeMeasure.product([0.5, gripLength])), 0],
      SPORT_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
    ),
    length: gripLength,
    radius: gripR,
  });
  const slingSite = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.quaternion(
      [0, AutoMovieArchetypeMeasure.difference(top, half), behind],
      SPORT_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
    ),
    length: slingHeight,
    radius: half,
  });
  const shaftMount = AutoMovieArchetypeLocalFrame.turns([0, axis, 0], []);
  const gripMount = AutoMovieArchetypeLocalFrame.turns([0, held, 0], []);
  const slingMount = AutoMovieArchetypeLocalFrame.turns([0, top, behind], []);
  const ports: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    shaftMount: AutoMovieArchetypeLocalFrame.port(shaftMount, "support"),
    gripMount: AutoMovieArchetypeLocalFrame.port(gripMount, "support"),
    slingMount: AutoMovieArchetypeLocalFrame.port(slingMount, "support"),
    grip: AutoMovieArchetypeLocalFrame.port(gripSite.frame, "support"),
    sling: AutoMovieArchetypeLocalFrame.port(slingSite.frame, "support"),
  };
  const frame = AutoMovieArchetypePart.frame(ports, { grip: gripSite, sling: slingSite });

  const whip = input.whip;
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      head: AutoMovieArchetypePart.use(head),
      shaft: AutoMovieArchetypePart.use(shaft),
      grip: AutoMovieArchetypePart.use(grip),
      sling: AutoMovieArchetypePart.use(sling),
    },
    joins: {
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shaftMount"), AutoMovieArchetypePart.ref("head", "base")),
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shaftMount"), AutoMovieArchetypePart.ref("shaft", "base")),
      grip: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "gripMount"), AutoMovieArchetypePart.ref("grip", "base")),
      sling: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "slingMount"), AutoMovieArchetypePart.ref("sling", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      sling: AutoMovieArchetypePart.ref("frame", "sling"),
      head: AutoMovieArchetypePart.ref("shaft", "head"),
      face: AutoMovieArchetypePart.ref("shaft", "face"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      sling: AutoMovieArchetypePart.ref("frame", "sling"),
      head: AutoMovieArchetypePart.ref("shaft", "head"),
      face: AutoMovieArchetypePart.ref("shaft", "face"),
    },
    totalKg: massKg,
    ...(whip === undefined
      ? {}
      : {
          groups: [{
            index: "link",
            count: {
              name: "links",
              value: whip.links ?? 8,
              least: 1,
              reason: "A flexible cane has at least one link.",
            },
            atSecond: {
              bends: [{
                form: "free",
                part: "shaft",
                bend: {
                  id: "whip",
                  held: "last",
                  about: { x: 1, y: 0, z: 0 },
                  length: whip.length,
                  turn: whip.turn,
                  links: whip.links ?? 8,
                  longest: whip.length,
                  turnPerLink: true,
                  halvings: 3,
                  carries: ["head"],
                },
              }],
            },
          }],
        }),
  });
}
