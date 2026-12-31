import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSeat } from "../../../models/furniture/AutoMovieArchetypeSeat";
import { MOST_COPIES } from "../../authored-measures/MOST_COPIES";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { caseSolids } from "../mechanism/caseSolids";
import { cornerCopies } from "../mechanism/cornerCopies";
import { cornerGrips } from "../mechanism/cornerGrips";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { ledgeContact } from "../mechanism/ledgeContact";
import { memberGroup } from "../mechanism/memberGroup";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { prefixed } from "../mechanism/prefixed";
import { seatContact } from "../mechanism/seatContact";
import { sized } from "../mechanism/sized";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { starBase } from "./starBase";

type Dimension = Exclude<AutoMovieArchetypeSeat.AuthoredDimension, "mass">;
type Drawn =
  | "seatWidth" | "seatDepth" | "leg" | "diagonal"
  | "cornerSpan" | "cornerSide" | "legInset" | "footrestHalf";

/** The named seat whose reference gives the open sizes of a seat of stated parts. */
function alike({ base, footrest, shared, arms }: AutoMovieArchetypeSeat.IForm): AutoMovieArchetypeSeat.Kind {
  if (base === "column") return "office";
  if (base === "plinth") return "sofa";
  if (footrest) return "barStool";
  if (shared) return "bench";
  return arms === "none" ? "dining" : "armchair";
}

/** Declare a pan at its height, what carries it, and the back and arms that stand on it. */
export function declareSeatedPart(params: AutoMovieArchetypeSeat.IPartParams = {}): IAutoMoviePartAssembly {
  const { kind = "dining", form: own, places: count, mass, squeeze: _squeeze, drawings: _drawings, ...stated } = params;
  const form: AutoMovieArchetypeSeat.IForm = own ?? AutoMovieArchetypeSeat.FORMS[kind];
  const reference = AutoMovieArchetypeSeat.REFERENCE[own === undefined ? kind : alike(own)];
  const size = sized<Dimension>(
    {
      ...AutoMovieArchetypeSeat.REFERENCE.sofa,
      ...AutoMovieArchetypeSeat.REFERENCE.barStool,
      ...AutoMovieArchetypeSeat.REFERENCE.office,
      ...reference,
    },
    stated,
  );
  const places: number = form.shared ? (count ?? reference.places ?? 2) : 1;
  const each: number | undefined = mass ?? reference.mass;
  const cornered = form.arms === "panels" && form.back !== "none";
  const roundBar = form.base === "legs" && form.footrest && form.pan === "round";
  if (!roundBar && !cornered) return buildSeat(size, form, places, each, params);
  const rectangularCorner = cornered && form.pan !== "round";
  return declareDrawnPart<Drawn>({
    family: "seat",
    units: {
      seatWidth: "m", seatDepth: "m", leg: "m", diagonal: "degrees",
      cornerSpan: "m", cornerSide: "m", legInset: "m", footrestHalf: "m",
    },
    laws: {
      ...(roundBar ? {
        legInset: {
          operator: "*", left: 0.5,
          right: {
            operator: "-",
            left: { operator: "*", left: places, right: { dimension: "seatWidth" } },
            right: { dimension: "leg" },
          },
        },
        footrestHalf: { type: "projection", length: "legInset", angle: "diagonal", axis: "along" },
      } : {}),
      ...(cornered ? {
        cornerSpan: {
          operator: "min", left: { dimension: "seatWidth" },
          right: { dimension: form.pan === "round" ? "seatWidth" : "seatDepth" },
        },
        cornerSide: { type: "projection", length: "cornerSpan", angle: "diagonal", axis: "along" },
      } : {}),
    },
  }, {
    seatWidth: size.seatWidth,
    ...(rectangularCorner ? { seatDepth: size.seatDepth } : {}),
    ...(roundBar ? { leg: size.leg } : {}),
    diagonal: 45,
  }, (drawn) => buildSeat({
    ...size,
    seatWidth: drawn.seatWidth,
    ...(rectangularCorner ? { seatDepth: drawn.seatDepth } : {}),
    ...(roundBar ? { leg: drawn.leg } : {}),
  }, form, places, each, params, drawn));
}

function buildSeat(
  size: Readonly<Record<Dimension, PartMeasure>>,
  form: AutoMovieArchetypeSeat.IForm,
  places: number,
  each: number | undefined,
  { squeeze, drawings, ...stated }: AutoMovieArchetypeSeat.IPartParams,
  diagonal?: Readonly<Record<"footrestHalf" | "cornerSide", PartMeasure>>,
): IAutoMoviePartAssembly {
  const { seatHeight: height, slab, panel, tube } = size;
  const round: boolean = form.pan === "round";
  const width: PartMeasure = times(places, size.seatWidth);
  const depth: PartMeasure = round ? width : size.seatDepth;
  const x: PartMeasure = times(0.5, width);
  const z: PartMeasure = times(0.5, depth);
  const rear: PartMeasure = times(-1, z);
  const under: PartMeasure = minus(height, slab);
  const soft: IPartSolid["material"] = form.upholstered ? "polyurethaneFoam" : "birch";
  const radius: PartMeasure = times(0.5, size.leg);
  const inset = minus(x, radius);
  const feet = (length: PartMeasure, share: number): IPartSolid => round
    ? {
        ...barSolid("birch", [radius, 0], [0, 0, inset], [0, length, inset], heft(share)),
        turn: tilted("y", 45),
        course: { shape: { type: "circle" }, count: 4, least: 4, first: 0 },
      }
    : tubeSolid("birch", [radius, 0], length, [0, 0, 0], {
        copies: cornerCopies(inset, minus(z, radius), 0),
        ...heft(share),
      });

  // A plinth on feet: the arms and the edge boards hang a lip below it.
  const raised: boolean = form.base === "plinth" && stated.footHeight !== undefined;
  const foot: PartMeasure = raised ? size.footHeight : 0;
  const underside: PartMeasure = raised ? plus(foot, size.lip) : 0;

  const ground: Record<string, IPartSolid> = {};
  const solids: Record<string, IPartSolid> = {
    pan: {
      ...(round
        ? tubeSolid(soft, [x, 0], slab, [0, under, 0], heft(1.5))
        : blockSolid(soft, [times(-1, x), under, rear], [x, height, z], heft(times(1.5, places)))),
      ...(squeeze === undefined ? {} : { yields: squeeze }),
    },
  };
  const sites: Record<string, IPartContact> = { seat: seatContact([width, depth], [0, height, z]) };
  const members: Record<string, IPartMember> = {};
  if (form.shared) sites.top = padContact([width, depth], [0, height, 0], facing("+y"));

  const groups: IAutoMoviePartAssembly.IGroup[] = [];
  switch (form.base) {
    case "legs":
      ground.leg = feet(under, 0.4);
      if (form.footrest) {
        // The bar spans the front side of the square inscribed under a round pan.
        const legX = round ? diagonal!.footrestHalf : inset;
        const legZ = round ? legX : minus(z, radius);
        const bar: PartMeasure = minus(height, size.footrestDrop);
        const thick: PartMeasure = times(0.5, size.footrest);
        ground.footrest = tubeSolid(
          "steel",
          [thick, minus(thick, tube)],
          times(2, legX),
          [times(-1, legX), bar, legZ],
          { turn: facing("+x"), ...heft(0.4) },
        );
        for (const [name, share, middle] of [
          ["footrest", 2, 0],
          ["leftFootrest", 1, 0.5],
          ["rightFootrest", 1, -0.5],
        ] as const)
          sites[name] = gripContact(
            times(share, legX),
            thick,
            [times(middle, legX), bar, legZ],
            facing("+y"),
          );
      }
      break;
    case "column": {
      const { column, ...rolling } = starBase(form.spokes, size, under);
      ground.column = column!;
      groups.push({
        count: { name: "spokes", value: form.spokes, least: 3, most: MOST_COPIES, reason: "Three feet stand firm." },
        index: "foot",
        atFirst: memberGroup({ members: { body: { solids: rolling } } }),
      });
      break;
    }
    case "plinth":
      Object.assign(
        ground,
        prefixed(
          "plinth",
          caseSolids(
            "birch",
            [times(-1, x), underside, rear],
            [x, under, z],
            panel,
            ["left", "right", "back", "front", "bottom", "roof"],
            heft(places),
          ),
        ),
      );
      if (raised) {
        ground.foot = feet(underside, 0.2);
        for (const [name, way] of [
          ["boardFront", 1],
          ["boardRear", -1],
        ] as const)
          ground[name] = boxSolid(
            "birch",
            [width, size.lip, size.board],
            [0, times(0.5, plus(foot, underside)), times(way, minus(z, times(0.5, size.board)))],
            heft(0.8),
          );
      }
  }

  const reclining: boolean = form.back === "reclining";
  if (form.back !== "none") {
    // The back runs down behind the pan to what holds it.
    const held: PartMeasure = reclining
      ? minus(height, times(0.5, slab))
      : form.base === "plinth"
        ? underside
        : under;
    const top: PartMeasure = plus(height, size.backHeight);
    const middle: PartMeasure = minus(rear, times(0.5, panel));
    const backing: IPartMember = {
      solids: {
        back: blockSolid(
          soft,
          [times(-1, x), held, minus(rear, panel)],
          [x, top, rear],
          heft(times(1.5, places)),
        ),
      },
      sites: {
        back: padContact(
          [width, size.backHeight],
          [0, plus(height, times(0.5, size.backHeight)), rear],
          facing("+z"),
        ),
        grip: ledgeContact(
          width,
          panel,
          [0, minus(top, times(0.5, panel)), middle],
          facing("-z"),
        ),
        ...(form.upholstered
          ? { backTopDrape: padContact([width, panel], [0, top, middle], facing("+y")) }
          : {}),
      },
    };
    if (reclining) {
      const pin: PartMeasure = times(0.5, panel);
      solids.backPin = tubeSolid(
        "steel",
        [pin, minus(pin, tube)],
        width,
        [times(-1, x), held, rear],
        { turn: facing("+x"), ...heft(0.4) },
      );
      members.recline = {
        on: form.base === "column" ? "swivel" : "body",
        joint: {
          type: "hinge",
          at: [0, held, rear],
          turn: facing("-x", "+z"),
          range: [0, size.recline],
        },
        ...backing,
      };
    } else {
      Object.assign(solids, backing.solids);
      Object.assign(sites, backing.sites);
    }
  }

  const armed: boolean = form.arms !== "none";
  if (armed) {
    const length: PartMeasure = stated.armLength === undefined ? times(0.7, depth) : size.armLength;
    const pad: PartMeasure = plus(height, size.armHeight);
    const outer: PartMeasure = plus(x, size.arm);
    const front: PartMeasure = plus(rear, length);
    const middle: PartMeasure = plus(rear, times(0.5, length));
    const low: PartMeasure = form.arms === "posts" ? minus(pad, panel) : foot;
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const) {
      solids[`${side}Arm`] = blockSolid(
        form.arms === "posts" ? "polypropylene" : soft,
        [sign === 1 ? x : times(-1, outer), low, rear],
        [sign === 1 ? outer : times(-1, x), pad, front],
        heft(form.arms === "posts" ? 0.4 : 2),
      );
      sites[`${side}Arm`] = padContact(
        [size.arm, length],
        [times(sign, plus(x, times(0.5, size.arm))), pad, middle],
        facing("+y"),
      );
      if (form.arms === "posts") {
        const post: PartMeasure = times(0.5, size.post);
        solids[`${side}ArmPost`] = barSolid(
          "steel",
          [post, minus(post, tube)],
          [times(sign, minus(x, post)), minus(height, times(0.5, slab)), middle],
          [times(sign, plus(x, times(0.5, size.arm))), low, middle],
          heft(0.4),
        );
      }
    }
  }
  const cornered: boolean = form.arms === "panels" && form.back !== "none";
  if (cornered) {
    // The largest square that stands across the corner of the one between arm and back.
    const side = diagonal!.cornerSide;
    const seat: PartMeasure = minus(side, size.cornerGap);
    const reach = plus(side, times(0.5, seat));
    for (const [name, sign] of [
      ["leftCornerSeat", 1],
      ["rightCornerSeat", -1],
    ] as const)
      members[`${name}Frame`] = {
        on: form.base === "column" ? "swivel" : "body",
        mount: { at: [times(sign, x), height, rear], turn: tilted("y", times(-45, sign)) },
        sites: { [name]: seatContact([seat, seat], [0, 0, reach]) },
      };
  }

  const across: PartMeasure = minus(x, size.gripOffset);
  const free: PartMeasure = times(2, size.gripOffset);
  const lifts: Readonly<Record<string, IPartContact>> = raised
    ? cornerGrips(
        across,
        minus(z, times(0.5, size.board)),
        plus(foot, times(0.5, size.board)),
        size.board,
        "x",
        free,
      )
    : form.base !== "legs"
      ? {}
      : form.arms === "panels"
        ? cornerGrips(
            across,
            minus(z, size.gripInset),
            minus(height, times(0.5, slab)),
            slab,
            "x",
            free,
          )
        : form.shared
          ? cornerGrips(
              minus(x, size.gripInset),
              minus(z, size.gripOffset),
              minus(height, times(0.5, slab)),
              slab,
              "z",
              free,
            )
          : {};
  Object.assign(sites, lifts);

  const names = new Set([
    ...Object.keys(sites),
    ...Object.values(members).flatMap((member) => Object.keys(member.sites ?? {})),
  ]);
  const pairs = (
    [
      ["leftArm", "rightArm"],
      ["leftCornerSeat", "rightCornerSeat"],
      ["leftFootrest", "rightFootrest"],
      ["frontLeftGrip", "frontRightGrip"],
      ["rearLeftGrip", "rearRightGrip"],
    ] as const
  ).filter(([left]) => names.has(left));
  return declareMechanismPart({
    members:
      form.base === "column"
        ? {
            body: { solids: ground },
            swivel: {
              joint: { type: "hinge", at: [0, under, 0], turn: facing("+y"), range: "endless" },
              solids,
              sites,
            },
            ...members,
          }
        : { body: { solids: { ...ground, ...solids }, sites }, ...members },
    pairs,
    ...(form.base === "column"
      ? {
          opposed: ["swivel"],
          groups,
        }
      : {}),
    ...(form.shared && {
      counts: { places: { count: places, least: 1, reason: "Each sitter has a place." } },
    }),
    totalKg: each === undefined ? undefined : times(each, places),
    drawings,
  });
}
