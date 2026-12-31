import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedLead } from "../../../../templates/animals/AutoMovieArchetypeQuadrupedLead";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { partPort } from "../part-templates/partPort";
import { dressOf } from "../sport-parts/dressOf";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";

/**
 * Pure declarative quadruped neck collar and lead rope assembly.
 */
export function declareQuadrupedLeadPart(
  input: AutoMovieArchetypeQuadrupedLead.IPartParams = {},
): IAutoMoviePartAssembly {
  const neckRadius = input.neckRadius ?? 0.08;
  const width = input.width ?? 0.03;
  const thickness = input.thickness ?? 0.005;
  const leadLength = input.leadLength ?? 1.5;
  const leadRadius = input.leadRadius ?? 0.006;
  const side: "left" | "right" = input.side ?? "left";
  const massKg = input.massKg ?? 0.25;
  const material: string = input.material ?? "leather";

  const outerRadius = sum(neckRadius, thickness);
  const sideSign: number = side === "left" ? 1 : -1;

  const collarTurned = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: scaled(-0.5, width), radius: outerRadius, bore: neckRadius },
      { y: scaled(0.5, width), radius: outerRadius, bore: neckRadius },
    ],
    matter: {
      material,
      color: "#5a3a22",
      weight: { type: "allocated", share: 0.4 },
    },
    drawing: dressOf(TACK_DRESSES.worn, "collar"),
  });
  const collar: IAutoMoviePartLeaf = {
    ...collarTurned,
    ports: {
      base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      leadRing: partPort(
        [scaled(sideSign, outerRadius), 0, 0],
        "support",
        side === "left" ? PART_FRAMES.Y_TO_POS_X : PART_FRAMES.Y_TO_NEG_X,
      ),
    },
    sites: {
      leadRing: {
        frame: {
          xyz: [scaled(sideSign, outerRadius), 0, 0],
          xyzw: side === "left" ? PART_FRAMES.Y_TO_POS_X : PART_FRAMES.Y_TO_NEG_X,
        },
        holds: { turnY: { type: "open" } },
        surface: { type: "round", radius: scaled(2, leadRadius) },
      },
    },
  };

  const grip = partPort([0, scaled(0.8, leadLength), 0], "support", SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y);
  const leadTurned = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius: leadRadius },
      { y: leadLength, radius: leadRadius },
    ],
    matter: {
      material: "rope",
      color: "#c8b896",
      weight: { type: "allocated", share: 0.6 },
    },
  });
  const lead: IAutoMoviePartLeaf = {
    ...leadTurned,
    ports: {
      ring: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      grip,
      end: partPort([0, leadLength, 0], "support", PART_FRAMES.IDENTITY),
    },
    sites: {
      lead: {
        frame: grip.frame,
        holds: { turnX: { type: "open" } },
        surface: { type: "span", length: scaled(0.15, leadLength), radius: leadRadius },
      },
    },
  };

  return AutoMovieArchetypePart.assemble({
    base: "collar",
    uses: {
      collar: AutoMovieArchetypePart.use(collar),
      lead: AutoMovieArchetypePart.use(lead),
    },
    joins: {
      leadSwivel: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("collar", "leadRing"), AutoMovieArchetypePart.ref("lead", "ring"), "endless"),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("collar", "base"),
      leadRing: AutoMovieArchetypePart.ref("collar", "leadRing"),
      leadEnd: AutoMovieArchetypePart.ref("lead", "end"),
      lead: AutoMovieArchetypePart.ref("lead", "grip"),
    },
    controls: {
      leadSwivel: { joint: "leadSwivel" },
    },
    sites: {
      leadRing: AutoMovieArchetypePart.ref("collar", "leadRing"),
      lead: AutoMovieArchetypePart.ref("lead", "lead"),
    },
    totalKg: massKg,
  });
}
