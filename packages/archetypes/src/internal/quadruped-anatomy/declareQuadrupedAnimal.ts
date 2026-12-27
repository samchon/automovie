import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { stateLeggedRig } from "../entity-rigs/stateLeggedRig";
import { declareEquipmentDraw } from "../quadruped-equipment/declareEquipmentDraw";
import { declareQuadrupedEquipment } from "../quadruped-equipment/declareQuadrupedEquipment";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import type { ITackForm } from "../tack/ITackForm";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { declareTack } from "../tack/declareTack";
import { declareTackBack } from "../tack/declareTackBack";
import { drawTack } from "../tack/drawTack";
import type { IDeclareQuadrupedAnimalProps } from "./IDeclareQuadrupedAnimalProps";
import { QUADRUPED_MATERIALS } from "./QUADRUPED_MATERIALS";
import { QUADRUPED_PAIRS } from "./QUADRUPED_PAIRS";
import { QUADRUPED_RESTS } from "./QUADRUPED_RESTS";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import type { QuadrupedProportion } from "./QuadrupedProportion";
import { barrelLaws } from "./barrelLaws";
import { bendQuadrupedJoints } from "./bendQuadrupedJoints";
import { changeQuadrupedBody } from "./changeQuadrupedBody";
import { declareQuadrupedBody } from "./declareQuadrupedBody";
import { declareQuadrupedFrame } from "./declareQuadrupedFrame";
import { declareQuadrupedLead } from "./declareQuadrupedLead";
import { drawQuadrupedHead } from "./drawQuadrupedHead";
import { measureQuadruped } from "./measureQuadruped";
import { reshapesQuadruped } from "./reshapesQuadruped";

/** The barrel's radii, which the compiler solves from each row's girth. */
const BARREL = {
  across: { dimension: "barrelWidthRadius" },
  along: { dimension: "barrelDepthRadius" },
} as const;

/** What the author states of the animal's own size. */
const SPECIMEN: IAutoMovieModelLimit = {
  required: true,
  unit: "m",
  minimum: 0,
  maximum: null,
  open: "minimum",
  source: "Positive specimen measurement",
};

/** Each selected row supplies its own geometry, masses and equipment limits. */
export function declareQuadrupedAnimal<Id extends string>(
  props: IDeclareQuadrupedAnimalProps<Id>,
): IAutoMovieModelDeclaration<Id | CreateCohortQuadrupedAffordance> {
  const { lead, equipment, tack, build } = props;
  // A named cohort stands alone. One that no row has leaves every row, so that the draw names them.
  const named = props.rows.filter(({ key }) => key === props.cohort);
  const rows = named.length > 0 ? named : props.rows;
  const fitted = declareEquipmentDraw(lead, equipment);
  const bent = bendQuadrupedJoints(props.joints, build?.angles);
  // The cohort's measured weight is that of its own bare body only.
  const bare = props.mass === undefined && lead === undefined && equipment === undefined && tack === undefined
    && !reshapesQuadruped(build) && rows.every((row) => row.bareMass !== undefined);
  const variants = rows.map((row) => {
    const { key, humps } = row;
    const built = changeQuadrupedBody(row.body, build?.body);
    const body = { ...built, colors: { ...built.colors, ...props.colors } };
    const withers: number = build?.withers ?? row.withers;
    const scale: number = withers / row.withers;
    const { ears } = body.head;
    const own = row.fragments({ body, withers, scale });
    const leadFragments = lead ? [declareQuadrupedLead(lead)] : [];
    const equipmentFragments = equipment
      ? [declareQuadrupedEquipment({ params: equipment, humps })]
      : [];
    const fragments = [...own, ...leadFragments, ...equipmentFragments];
    const worn: readonly ITackForm[] = tack === undefined
      ? []
      : [
        declareTackBack(tack.saddleBehind),
        ...declareTack({ body, withersHeight: withers, saddleBehind: tack.saddleBehind }, tack),
      ];
    const carriedBy = (bone: "head" | "neck" | "hindquarters") =>
      [...fragments, ...worn].flatMap(({ carried }) => carried?.[bone] ?? []);
    const { trunk, track } = declareQuadrupedFrame({ body, withers, section: BARREL });
    const skeleton = declareQuadrupedBody({
      body, withers, section: BARREL,
      ears: ears === undefined ? row.ears : undefined,
      joints: bent,
      ranges: build?.ranges,
      muzzleRadius: { dimension: "headRadius" },
      carried: {
        head: carriedBy("head"),
        neck: carriedBy("neck"),
        hindquarters: carriedBy("hindquarters"),
      },
    });
    const reach = neckOf(body, withers);
    const neck = radiusOf("neck", body.neck.radius, withers, scaledGirth(row.girths?.neck, scale));
    const head = radiusOf("head", body.head.radius, withers, scaledGirth(row.girths?.head, scale));
    const fore = radiusOf("fore", quantity("foreRadius"), withers, scaledGirth(row.girths?.fore, scale));
    const when = { axis: "cohort", option: key };
    const option: IAutoMovieModelOption = {
      figures: {
        ...(build?.withers === undefined ? { withersHeight: withers } : {}),
        ...(build?.girth === undefined ? { girth: row.girth * scale } : {}),
        backHeight: body.back * withers,
        ...reach.figures,
        ...neck.figures,
        ...head.figures,
        ...fore.figures,
        torsoAcross: body.section.across, torsoAlong: body.section.along,
        ...(bare ? { mass: row.bareMass! } : {}),
        ...(ears ? { earWidth: ears.width * withers, earThickness: ears.plateThickness * withers } : {}),
      },
      laws: {
        ...barrelLaws(),
        ...reach.laws,
        ...neck.laws,
        ...head.laws,
        ...fore.laws,
        ...row.laws,
        trunkLength: scaled(1, trunk), limbTrack: scaled(1, track),
        ...(ears ? { earDiagonal: { type: "distance", offsets: ["earWidth", "earThickness"] } } as const : {}),
      },
    };
    return {
      key, option, contacts: skeleton.contacts,
      drawings: props.detail === "high"
        ? drawQuadrupedHead(body.head, withers).map((drawing) => ({ ...drawing, when }))
        : [],
      worn: drawTack(worn),
      parts: [...skeleton.parts, ...[...fragments, ...worn].flatMap((f) => f.parts ?? [])].map((
        part,
      ) => ({ roughness: 0.8, ...part, when })),
      connections: [...skeleton.connections, ...[...fragments, ...worn].flatMap((
        f,
      ) => f.connections ?? [])].map(
        (connection) => ({ ...connection, when }),
      ),
      fits: [...skeleton.fits, ...[...fragments, ...worn].flatMap((f) => f.fits ?? [])].map(
        (fit) => ({ ...fit, when }),
      ),
      lines: worn.flatMap((f) => f.lines ?? []).map((line) => ({ roughness: 0.8, ...line, when })),
      unknowns: skeleton.unknowns.map((unknown) => ({ ...unknown, when })),
      equations: skeleton.equations.map((equation) => ({ ...equation, when })),
      joints: [...skeleton.joints, ...worn.flatMap((f) => f.joints ?? [])].map((
        joint,
      ) => ({ ...joint, when })),
      couplings: worn.flatMap((f) => f.couplings ?? []),
      sites: [
        ...own.flatMap((f) => f.sites ?? []),
        ...leadFragments.flatMap((f) => f.sites ?? []),
        ...equipmentFragments.flatMap((f) => f.sites ?? []),
        ...worn.flatMap((f) => f.sites ?? []),
      ].map((site) => ({ ...site, when })),
    };
  });
  const { worn } = variants[0]!;
  const model: IAutoMovieModelDeclaration<Id | CreateCohortQuadrupedAffordance> = {
    type: "model", location: props.location, id: props.id ?? props.family, name: props.name,
    draw: {
      family: props.family, seed: props.seed,
      units: {
        ...QUADRUPED_UNITS, ...fitted.units, ...worn.units, ...props.units,
        neckLength: "m", neckPitch: "degrees", neckRise: "m", neckRun: "m", foreGirth: "m", foreRadius: "m",
        neckRadius: "m", neckGirth: "m", headGirth: "m", trunkLength: "m", limbTrack: "m", backHeight: "m", headRadius: "m",
        torsoAcross: "", torsoAlong: "", barrelWidthRadius: "m", barrelDepthRadius: "m",
        earWidth: "m", earThickness: "m", earDiagonal: "m",
      },
      fixed: {
        ...fitted.fixed, ...worn.fixed, mass: props.mass,
        withersHeight: build?.withers, girth: build?.girth,
      },
      choices: { cohort: {
        value: props.cohort,
        options: Object.fromEntries(variants.map(({ key, option }) => [key, option])),
      } },
      limits: {
        ...fitted.limits, ...worn.limits,
        ...(build?.withers === undefined ? {} : { withersHeight: SPECIMEN }),
        ...(build?.girth === undefined ? {} : { girth: SPECIMEN }),
        ...(bare ? {} : {
          mass: { required: true, unit: "kg", minimum: 0, maximum: null, open: "minimum", source: "Positive complete animal mass including tack" },
        } as const),
      },
      laws: fitted.laws,
    },
    parts: variants.flatMap((v) => v.parts),
    connections: variants.flatMap((v) => v.connections),
    fits: variants.flatMap((v) => v.fits),
    unknowns: variants.flatMap((v) => v.unknowns),
    equations: variants.flatMap((v) => v.equations),
    joints: variants.flatMap((v) => v.joints),
    sites: touching(variants.flatMap((v) => v.sites)),
    lines: variants.flatMap((v) => v.lines),
    rig: stateLeggedRig({
      root: "trunk",
      contacts: variants[0]!.contacts,
      // Every cohort wears the same tack.
      own: {
        sites: QUADRUPED_RESTS,
        couplings: variants[0]!.couplings,
        materials: QUADRUPED_MATERIALS,
      },
      joints: variants[0]!.joints,
      // A site that only some cohorts have cannot be named for all of them.
      sites: variants[0]!.sites.filter(({ id }) => variants.every(({ sites }) => sites.some((
        site,
      ) => site.id === id))),
      feet: AutoMovieArchetypeQuadrupedBody.LIMBS,
      paired: QUADRUPED_PAIRS,
      hangs: true,
    }),
    physics: { mass: { dimension: "mass" }, material: "skin" },
  };
  return dressModel(model, props.detail, TACK_DRESSES.worn, () =>
    variants.flatMap((variant) => variant.drawings),
  );
}

/**
 * The neck from its root to the poll: its length and pitch where the body states
 * them, and otherwise how far the poll lies above and ahead of the root.
 */
function neckOf(
  { neck, head: { poll } }: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>,
  withers: number,
): Required<Pick<IAutoMovieModelOption, "figures" | "laws">> {
  if (!("length" in poll))
    return {
      figures: {
        neckRise: (poll.rise + neck.root) * withers,
        neckRun: poll.ahead * withers,
      },
      laws: { neckLength: { type: "distance", offsets: ["neckRise", "neckRun"] } },
    };
  const length = measureQuadruped(poll.length, withers);
  return typeof length === "number"
    ? { figures: { neckPitch: poll.pitch, neckLength: length }, laws: {} }
    : {
        figures: { neckPitch: poll.pitch },
        laws: { neckLength: scaled(1, length) },
      };
}

/**
 * What decides a round bar's radius: the number the body states, the girth
 * measured round the bar, or the body's own expression where nobody measured one.
 */
function radiusOf(
  bar: "neck" | "head" | "fore",
  radius: QuadrupedProportion,
  withers: number,
  girth: number | undefined,
): Required<Pick<IAutoMovieModelOption, "figures" | "laws">> {
  if (typeof radius === "number")
    return { figures: { [`${bar}Radius`]: radius * withers }, laws: {} };
  if (girth === undefined)
    return {
      figures: {},
      laws: "dimension" in radius && radius.dimension === `${bar}Radius`
        ? {}
        : { [`${bar}Radius`]: scaled(1, radius) },
    };
  return {
    figures: { [`${bar}Girth`]: girth },
    laws: {
      [`${bar}Radius`]: {
        operator: "/",
        left: { dimension: `${bar}Girth` },
        right: 2 * Math.PI,
      },
    },
  };
}

/** A cohort's measured girth on an animal of another height. */
function scaledGirth(
  girth: number | undefined,
  scale: number,
): number | undefined {
  return girth === undefined ? undefined : girth * scale;
}
