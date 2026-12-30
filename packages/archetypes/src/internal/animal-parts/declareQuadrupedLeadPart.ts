import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedLead } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedLead";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { partPort } from "../part-templates/partPort";
import { dressOf } from "../sport-parts/dressOf";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";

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

  const collar = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: scaled(-0.5, width), outer: outerRadius, inner: neckRadius },
          { y: scaled(0.5, width), outer: outerRadius, inner: neckRadius },
        ],
      },
      material,
      color: "#5a3a22",
      weight: { type: "allocated", share: 0.4 },
    },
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
    drawing: dressOf(TACK_DRESSES.worn, "collar"),
  });

  const grip = partPort([0, scaled(0.8, leadLength), 0], "support", SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y);
  const lead = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: leadRadius, inner: 0 },
          { y: leadLength, outer: leadRadius, inner: 0 },
        ],
      },
      material: "rope",
      color: "#c8b896",
      weight: { type: "allocated", share: 0.6 },
    },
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
  });

  return A.assemble({
    base: "collar",
    uses: {
      collar: A.use(collar),
      lead: A.use(lead),
    },
    joins: {
      leadSwivel: A.hinge(A.ref("collar", "leadRing"), A.ref("lead", "ring"), "endless"),
    },
    ports: {
      base: A.ref("collar", "base"),
      leadRing: A.ref("collar", "leadRing"),
      leadEnd: A.ref("lead", "end"),
      lead: A.ref("lead", "grip"),
    },
    controls: {
      leadSwivel: { joint: "leadSwivel" },
    },
    sites: {
      leadRing: A.ref("collar", "leadRing"),
      lead: A.ref("lead", "lead"),
    },
    totalKg: massKg,
  });
}
