import { TEXTILE_INPUTS } from "./internal/TEXTILE_INPUTS";
import { TOOL_INPUTS } from "./internal/TOOL_INPUTS";
import { AutoMovieArchetypeCord } from "../../models/props/equipment/AutoMovieArchetypeCord";
import { AutoMovieArchetypeScenicParadeBanner } from "../../models/props/equipment/AutoMovieArchetypeScenicParadeBanner";
import { AutoMovieArchetypeScenicStandard } from "../../models/props/equipment/AutoMovieArchetypeScenicStandard";
import { AutoMovieArchetypeCloth } from "../../models/props/household/AutoMovieArchetypeCloth";
import { AutoMovieArchetypeTableKnife } from "../../models/props/tool/AutoMovieArchetypeTableKnife";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { faultyCases } from "./internal/faultyCases";

/** A short, thick standard with a large banner, of an author's own sizes. */
function ownStandard(
  change: Partial<Record<AutoMovieArchetypeScenicStandard.StatedDimension, number>>,
) {
  return AutoMovieArchetypeScenicStandard.create({
    location: { file: "src/executable/cases/textileCases.ts", line: 17, column: 10 },
    kind: "banner",
    length: 2.4,
    shaftDiameter: 0.05,
    headSpan: 0.9,
    faceDepth: 0.004,
    mass: 3.2,
    ...change,
  });
}

/** A low, wide parade banner on thick poles, of an author's own sizes. */
function ownParadeBanner(
  change: Partial<AutoMovieArchetypeScenicParadeBanner.IParams>,
) {
  return AutoMovieArchetypeScenicParadeBanner.create({
    location: { file: "src/executable/cases/textileCases.ts", line: 34, column: 10 },
    width: 4,
    panelHeight: 1.1,
    depth: 0.003,
    poleHeight: 2.6,
    poleDiameter: 0.05,
    mass: 7,
    ...change,
  });
}

/** The model's lowest point is on the surface it is placed on. */
const RESTING: IArchetypePromise = {
  name: "the model rests at height zero",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};

/** The model spans one of its own dimensions along one axis. */
function measures(
  along: "x" | "y" | "z",
  dimension: string,
): IArchetypePromise {
  return {
    name: `the model spans its ${dimension} along ${along}`,
    read: { type: "extent", along },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}

/** One contact sits at a share of a dimension from the origin. */
function at(
  site: string,
  along: "x" | "y" | "z",
  dimension: string,
  times: number,
): IArchetypePromise {
  return {
    name: `the ${site} contact sits at its share of the ${dimension}`,
    read: { type: "distance", from: { at: {} }, to: { site }, along },
    equals: { read: { type: "dimension", id: dimension }, times },
    within: 1e-9,
  };
}

/** A towel or sheet laid flat, pinched at its four corners. */
function flat(model: "towel" | "sheet"): IArchetypeCase {
  return {
    create: () => AutoMovieArchetypeCloth.create({ location: { file: "src/executable/cases/textileCases.ts", line: 55, column: 19 },  ...TEXTILE_INPUTS.cloth[model] }),
    promises: [
      RESTING,
      measures("x", "width"),
      measures("y", "thickness"),
      measures("z", "length"),
      at("frontLeftCorner", "x", "width", 0.5),
      at("frontLeftCorner", "z", "length", 0.5),
      at("backRightCorner", "x", "width", -0.5),
      at("backRightCorner", "z", "length", -0.5),
    ],
  };
}

/** A line laid straight along X with a hold at each end. */
function line(model: "rope" | "lace"): IArchetypeCase {
  return {
    create: () => AutoMovieArchetypeCord.create({ location: { file: "src/executable/cases/textileCases.ts", line: 72, column: 19 },  ...TEXTILE_INPUTS.cord[model] }),
    promises: [
      RESTING,
      measures("x", "length"),
      at("firstEnd", "x", "length", 0.5),
      at("secondEnd", "x", "length", -0.5),
      at("firstEnd", "y", "diameter", 0.5),
    ],
  };
}

/** A thick mooring rope of an author's sizes. */
function ownRope(change: Partial<AutoMovieArchetypeCord.IParams>) {
  return AutoMovieArchetypeCord.create({
    location: { file: "src/executable/cases/textileCases.ts", line: 118, column: 10 },
    id: "mooring-rope",
    model: "rope",
    name: "mooring rope",
    color: "#e7e2d2",
    length: 12,
    diameter: 0.048,
    linearMass: 1.4,
    ...change,
  });
}

/** A carried standard: a staff from the ground with its head ahead of it. */
function standard(
  kind: AutoMovieArchetypeScenicStandard.Kind,
  create: IArchetypeCase["create"] = () =>
    AutoMovieArchetypeScenicStandard.create({
      location: { file: "src/executable/cases/textileCases.ts", line: 87, column: 5 },
      kind,
      ...TEXTILE_INPUTS.standard,
    }),
): IArchetypeCase {
  const dimension = (id: string): IArchetypePromise.Bound => ({
    read: { type: "dimension", id },
  });
  return {
    create,
    promises: [
      RESTING,
      measures("y", "length"),
      {
        name: "the shaft rises from the ground to the length",
        read: { type: "extent", parts: ["shaft"], along: "y" },
        equals: dimension("length"),
        within: 1e-9,
      },
      {
        name: "the head is its headSpan square across",
        read: { type: "extent", parts: ["panel"], along: "x" },
        equals: dimension("headSpan"),
        within: 1e-9,
      },
      {
        name: "the head is its headSpan tall",
        read: { type: "extent", parts: ["panel"], along: "y" },
        equals: dimension("headSpan"),
        within: 1e-9,
      },
      {
        name: "the head is its faceDepth deep",
        read: { type: "extent", parts: ["panel"], along: "z" },
        equals: dimension("faceDepth"),
        within: 1e-9,
      },
      {
        name: "the head faces forward of the staff's axis",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "face" },
          along: "z",
        },
        least: {
          read: { type: "dimension", id: "shaftDiameter" },
          times: 0.5,
        },
      },
      {
        name: "the face looks out along +Z",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the grip closes round the shaft diameter",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: dimension("shaftDiameter"),
        within: 1e-9,
      },
      {
        name: "the grip runs from the ground to the underside of the head",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "length" },
          times: 0.5,
          plus: {
            read: { type: "dimension", id: "headSpan" },
            times: -0.5,
            plus: { read: { type: "dimension", id: "shaftDiameter" }, times: -0.25 },
          },
        },
        within: 1e-9,
      },
      {
        name: "the grip is as long as the clear shaft under the head",
        read: { type: "size", site: "grip", of: "length" },
        equals: {
          read: { type: "dimension", id: "length" },
          plus: {
            read: { type: "dimension", id: "headSpan" },
            times: -1,
            plus: { read: { type: "dimension", id: "shaftDiameter" }, times: -0.5 },
          },
        },
        within: 1e-9,
      },
      {
        name: "the head's underside stands at the top of the grip",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["panel"], align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "size", site: "grip", of: "length" } },
        within: 1e-9,
      },
      ...(kind === "banner"
        ? [
            {
              name: "the seam runs along the head's upper edge",
              read: {
                type: "distance",
                from: { parts: ["panel"], align: { y: "max" } },
                to: { site: "seam" },
                along: "y",
              },
              equals: 0,
              within: 1e-9,
            } as const,
          ]
        : []),
    ],
  };
}

/** A parade banner carried by its two poles, its face on the panel front. */
function paradeBanner(
  create: IArchetypeCase["create"] = () =>
    AutoMovieArchetypeScenicParadeBanner.create({
      location: { file: "src/executable/cases/textileCases.ts", line: 217, column: 5 },
      ...TEXTILE_INPUTS.parade,
    }, 1),
): IArchetypeCase {
  const dimension = (id: string): IArchetypePromise.Bound => ({
    read: { type: "dimension", id },
  });
  return {
    create,
    promises: [
      RESTING,
      {
        name: "the panel spans the banner's width",
        read: { type: "extent", parts: ["panel"], along: "x" },
        equals: dimension("width"),
        within: 1e-9,
      },
      {
        name: "the panel spans its panelHeight",
        read: { type: "extent", parts: ["panel"], along: "y" },
        equals: dimension("panelHeight"),
        within: 1e-9,
      },
      {
        name: "the panel spans its depth",
        read: { type: "extent", parts: ["panel"], along: "z" },
        equals: dimension("depth"),
        within: 1e-9,
      },
      {
        name: "the poles rise from the floor to poleHeight",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftPole", "rightPole"], align: { y: "max" } },
          along: "y",
        },
        equals: dimension("poleHeight"),
        within: 1e-9,
      },
      {
        name: "the left grip stands on the panel's -X edge pole",
        read: {
          type: "distance",
          from: { parts: ["panel"], align: { x: "min" } },
          to: { site: "leftGrip" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the right grip stands on the panel's +X edge pole",
        read: {
          type: "distance",
          from: { parts: ["panel"], align: { x: "max" } },
          to: { site: "rightGrip" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the panel is fast to the left pole along its height",
        read: { type: "size", site: "leftSeam", of: "depth" },
        equals: dimension("panelHeight"),
        within: 1e-9,
      },
      {
        name: "the right seam lies on the right pole",
        read: {
          type: "distance",
          from: { site: "rightGrip" },
          to: { site: "rightSeam" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the left grip closes round its pole",
        read: { type: "size", site: "leftGrip", of: "aperture" },
        equals: dimension("poleDiameter"),
        within: 1e-9,
      },
      {
        name: "the right grip closes round its pole",
        read: { type: "size", site: "rightGrip", of: "aperture" },
        equals: dimension("poleDiameter"),
        within: 1e-9,
      },
      {
        name: "the face looks out along +Z",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the left grip runs from the ground to the underside of the panel",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "leftGrip" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "poleHeight" },
          times: 0.5,
          plus: { read: { type: "dimension", id: "panelHeight" }, times: -0.5 },
        },
        within: 1e-9,
      },
      {
        name: "the right grip runs from the ground to the underside of the panel",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "rightGrip" },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "poleHeight" },
          times: 0.5,
          plus: { read: { type: "dimension", id: "panelHeight" }, times: -0.5 },
        },
        within: 1e-9,
      },
      {
        name: "the left grip is as long as the bare pole below the panel",
        read: { type: "size", site: "leftGrip", of: "length" },
        equals: {
          read: { type: "dimension", id: "poleHeight" },
          plus: { read: { type: "dimension", id: "panelHeight" }, times: -1 },
        },
        within: 1e-9,
      },
      {
        name: "the right grip is as long as the bare pole below the panel",
        read: { type: "size", site: "rightGrip", of: "length" },
        equals: {
          read: { type: "dimension", id: "poleHeight" },
          plus: { read: { type: "dimension", id: "panelHeight" }, times: -1 },
        },
        within: 1e-9,
      },
      {
        name: "the panel hangs from the bare pole height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["panel"], align: { y: "min" } },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "poleHeight" },
          plus: { read: { type: "dimension", id: "panelHeight" }, times: -1 },
        },
        within: 1e-9,
      },
    ],
  };
}

/** The facts of held cloths, lines, carried standards and a table knife. */
export const textileCases: Readonly<Record<string, IArchetypeCase>> = {
  "textile-towel": flat("towel"),
  "textile-sheet": flat("sheet"),
  "textile-flag": {
    create: () => AutoMovieArchetypeCloth.create({ location: { file: "src/executable/cases/textileCases.ts", line: 350, column: 19 },  ...TEXTILE_INPUTS.cloth.flag }),
    promises: [
      RESTING,
      measures("y", "staffLength"),
      {
        name: "the staff grip runs up the exposed shaft",
        read: { type: "angle", from: { site: "grip", axis: "x" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the hand closes around the measured diameter",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: 0.0275,
        within: 1e-9,
      },
      {
        name: "the usable grip ends where the hoist begins",
        read: { type: "size", site: "grip", of: "length" },
        equals: 1.95 - 0.755,
        within: 1e-9,
      },
      at("grip", "y", "staffLength", (1.95 - 0.755) / (2 * 1.95)),
    ],
  },
  "textile-rope": line("rope"),
  "textile-lace": line("lace"),
  "textile-mooring-rope": {
    create: () => ownRope({}),
    promises: [
      RESTING,
      measures("x", "length"),
      measures("y", "diameter"),
      {
        name: "the rope weighs its mass per metre times its length",
        read: { type: "mass" },
        equals: 16.8,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ownRope, {
    "textile-rope-without-a-thickness": [{ diameter: 0 }, "Measured line diameter."],
    "textile-rope-without-a-weight": [{ linearMass: 0 }, "Mass of one metre of line."],
  }),
  "textile-standard-banner": standard("banner"),
  "textile-standard-roundel": standard("roundel"),
  "textile-standard-of-an-authors-sizes": standard("banner", () => ownStandard({})),
  "textile-parade-banner": paradeBanner(),
  "textile-parade-banner-of-an-authors-sizes": paradeBanner(() => ownParadeBanner({})),
  ...faultyCases(ownStandard, {
    "textile-standard-shorter-than-its-head": [
      { length: 0.8 },
      "Staff extending below the head.",
    ],
    // The head hangs half a staff's thickness below the top.
    "textile-standard-without-a-clear-grip": [
      { length: 0.91 },
      "Staff extending below the head.",
    ],
    "textile-standard-with-a-staff-wider-than-its-head": [
      { headSpan: 0.04 },
      "Shaft narrower than its head.",
    ],
  }),
  ...faultyCases(ownParadeBanner, {
    "textile-parade-banner-with-poles-in-one": [
      { width: 0.05 },
      "The poles must be separate.",
    ],
    "textile-parade-banner-without-a-bare-pole": [
      { poleHeight: 1.1 },
      "Bare grip below the panel.",
    ],
  }),
  "textile-table-knife": {
    create: () => AutoMovieArchetypeTableKnife.create({ location: { file: "src/executable/cases/textileCases.ts", line: 358, column: 19 },  ...TOOL_INPUTS.knife, model: "eichenlaub" }, 1),
    promises: [
      RESTING,
      measures("y", "length"),
      {
        name: "the blade runs its blade length up from the handle's top",
        read: {
          type: "distance",
          from: { parts: ["handle"], align: { y: "max" } },
          to: { parts: ["blade"], align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "blade" } },
        within: 1e-9,
      },
      {
        name: "the cutting edge looks out along +Z",
        read: { type: "angle", from: { site: "face", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the tip ends the straight edge, one width of the blade before its end",
        read: { type: "distance", from: { site: "face" }, to: { site: "tip" }, along: "y" },
        equals: 0.125 / 2 - 0.017,
        within: 1e-9,
      },
      {
        name: "the cutting edge lies on the blade's +Z edge",
        read: { type: "distance", from: { at: {} }, to: { site: "face" }, along: "z" },
        equals: {
          read: {
            type: "distance",
            from: { at: {} },
            to: { parts: ["blade"], align: { z: "max" } },
            along: "z",
          },
        },
        within: 1e-9,
      },
      {
        name: "the cutting edge sits at the blade's middle",
        read: { type: "distance", from: { at: {} }, to: { site: "face" }, along: "y" },
        equals: {
          read: {
            type: "distance",
            from: { at: {} },
            to: { parts: ["blade"], align: { y: "center" } },
            along: "y",
          },
        },
        within: 1e-9,
      },
      {
        name: "the cutting edge runs the blade's length",
        read: { type: "size", site: "face", of: "length" },
        equals: { read: { type: "dimension", id: "blade" } },
        within: 1e-9,
      },
    ],
  },
};
