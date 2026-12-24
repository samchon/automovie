import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidAtlas } from "../../geometry/solid/IAutoMovieSolidAtlas";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidRail } from "../../geometry/solid/IAutoMovieSolidRail";
import type { IAutoMovieSolidRailPartWidth } from "../../geometry/solid/IAutoMovieSolidRailPartWidth";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometrySolidTraceOperations from "../../operations/AutoMovieGeometrySolidTraceOperations";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidDomainJet1 } from "../solid-trace/solidDomainJet1";
import type { ISolidRailAtlasJet } from "./ISolidRailAtlasJet";
import type { ISolidRailContactCache } from "./ISolidRailContactCache";
import type { ISolidRailExplainJets } from "./ISolidRailExplainJets";
import type { ISolidRailSolve } from "./ISolidRailSolve";
import type { ISolidRailSolveAtlasSection } from "./ISolidRailSolveAtlasSection";
import { SOLID_RAIL_ROUNDING } from "./SOLID_RAIL_ROUNDING";
import { SOLID_RAIL_STEPS } from "./SOLID_RAIL_STEPS";
import { SOLID_RAIL_SWITCHES } from "./SOLID_RAIL_SWITCHES";
import { solidRailLeaned } from "./solidRailLeaned";
import { solidRailOffset } from "./solidRailOffset";
import { solidRailPlane } from "./solidRailPlane";
import { solidRailSection } from "./solidRailSection";
import { solidRailSolveAtlas } from "./solidRailSolveAtlas";
import { solidRailSolveProject } from "./solidRailSolveProject";
import { solidRailSquare } from "./solidRailSquare";

const solidDomainJet = AutoMovieGeometrySolidTraceOperations.solidDomainJet;

export function solidRailExplain(
  part: IAutoMovieSolidSurface,
  host: IAutoMovieSolidAtlas,
  curve: IAutoMovieSolidIntersection.IPoint,
  keep: IAutoMovieSolidRail.Keep,
  width: IAutoMovieSolidRailPartWidth,
  hostWidth: number,
  mode: IAutoMovieSolidRail.Mode = "station",
  toward?: IAutoMovieSolidRail.IToward,
  lean: number = 1,
  projectLeanAtRail: boolean = false,
  outJets?: ISolidRailExplainJets,
  contactSlot?: { value: ISolidRailContactCache | undefined },
): IAutoMovieSolidRail.IExplanation {
  const quantities: Record<string, number> = {
    face: curve.face,
    s: curve.s,
    phi: curve.phi,
    y: curve.y,
    theta: curve.theta,
    hostWidth,
    ...(width.type === "chord"
      ? { partWidth: width.chord }
      : { partStation: width.station }),
  };
  const warnings: IAutoMovieGeometryError[] = [];
  let sourceErrors: readonly IAutoMovieGeometryError[] | undefined;
  /** Explain the failed premise with the quantities and findings already read. */
  function refuse(premise: string): IAutoMovieSolidRail.IExplanation {
    return {
      rail: null,
      refusal: premise,
      quantities,
      ...(sourceErrors === undefined ? {} : { errors: sourceErrors }),
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  }
  /** Record the outcome of a first-order chart read used by the solve. */
  function readJet1(
    surface: IAutoMovieSolidSurface,
    u: number,
    v: number,
  ): ISolidSurfaceJet1 | null {
    const sampled: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
      surface,
      u,
      v,
    );
    if (sampled.warnings !== undefined) warnings.push(...sampled.warnings);
    if (!sampled.success) sourceErrors = sampled.errors;
    return sampled.value;
  }
  /** Record the outcome of a full second-order chart read used for rail ribbons. */
  function readJet(
    surface: IAutoMovieSolidSurface,
    u: number,
    v: number,
  ): IAutoMovieSolidSurface.IJet | null {
    const sampled = solidDomainJet(surface, u, v);
    if (sampled.warnings !== undefined) warnings.push(...sampled.warnings);
    if (!sampled.success) sourceErrors = sampled.errors;
    return sampled.value;
  }
  const cachedContact: ISolidRailContactCache | undefined = contactSlot?.value;
  let a: ISolidSurfaceJet1;
  let b: ISolidSurfaceJet1;
  let nA: AutoMovieVector3Tuple;
  let nB: AutoMovieVector3Tuple;
  let activeContact: ISolidRailContactCache | undefined = cachedContact;
  if (cachedContact !== undefined) {
    a = cachedContact.a;
    b = cachedContact.b;
    if (cachedContact.aWarnings !== undefined)
      warnings.push(...cachedContact.aWarnings);
    if (cachedContact.bWarnings !== undefined)
      warnings.push(...cachedContact.bWarnings);
    quantities.normals = cachedContact.normals;
    nA = cachedContact.nA;
    nB = cachedContact.nB;
  } else {
    const aWarningsStart: number = warnings.length;
    const readA: ISolidSurfaceJet1 | null = readJet1(part, curve.s, curve.phi);
    if (readA === null) return refuse("the part has no jet at the curve point");
    const aWarnings: readonly IAutoMovieGeometryError[] | undefined =
      warnings.length > aWarningsStart
        ? warnings.slice(aWarningsStart)
        : undefined;
    const surface: IAutoMovieSolidSurface = host.faces[curve.face]!;
    const bWarningsStart: number = warnings.length;
    const readB: ISolidSurfaceJet1 | null = readJet1(
      surface,
      curve.y,
      curve.theta,
    );
    if (readB === null)
      return refuse("the host face has no jet at the curve point");
    const bWarnings: readonly IAutoMovieGeometryError[] | undefined =
      warnings.length > bWarningsStart
        ? warnings.slice(bWarningsStart)
        : undefined;
    const outA: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
      AutoMovieGeometrySolidVector.cross(readA.u, readA.v),
    );
    const outB: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
      AutoMovieGeometrySolidVector.cross(readB.u, readB.v),
    );
    if (outA === null)
      return refuse("the part's normal vanishes at the curve point");
    if (outB === null)
      return refuse("the host's normal vanishes at the curve point");
    const normalsDot: number = AutoMovieGeometrySolidVector.dot(outA, outB);
    quantities.normals = normalsDot;
    nA = [
      outA[0] * part.orientation,
      outA[1] * part.orientation,
      outA[2] * part.orientation,
    ];
    nB = [
      outB[0] * surface.orientation,
      outB[1] * surface.orientation,
      outB[2] * surface.orientation,
    ];
    a = readA;
    b = readB;
    if (contactSlot !== undefined) {
      activeContact = {
        a,
        b,
        ...(aWarnings === undefined ? {} : { aWarnings }),
        ...(bWarnings === undefined ? {} : { bWarnings }),
        normals: normalsDot,
        nA,
        nB,
        hostComputed: false,
        hostToward: 0,
        hostAcross: null,
        hostQuantities: null,
        hostPlane: null,
        hostWorldAcross: null,
      };
      contactSlot.value = activeContact;
    }
  }

  // The part's kept side: along its station, or square to the curve.
  const partWidthType: "chord" | "station" = width.type;
  const partWidthValue: number =
    width.type === "chord" ? width.chord : width.station;
  let s: number;
  let phi: number = curve.phi;
  let partAcross: [number, number];
  let sigma: number;
  let cachedPartJet: IAutoMovieSolidSurface.IJet | null = null;
  let freshPartQuantities: Record<string, number> | undefined;
  if (
    activeContact !== undefined &&
    activeContact.partRailJet !== undefined &&
    activeContact.partRailMode === mode &&
    activeContact.partRailWidthType === partWidthType &&
    Object.is(activeContact.partRailWidthValue, partWidthValue) &&
    Object.is(activeContact.partRailLean, lean)
  ) {
    s = activeContact.partRailS!;
    phi = activeContact.partRailPhi!;
    sigma = activeContact.partRailSigma!;
    partAcross = [
      activeContact.partRailAcross![0],
      activeContact.partRailAcross![1],
    ];
    cachedPartJet = activeContact.partRailJet;
    if (activeContact.partRailQuantities !== undefined)
      for (const [k, v] of Object.entries(activeContact.partRailQuantities))
        quantities[k] = v;
  } else {
    const partQuantities: Record<string, number> = {};
    if (mode === "station") {
      // A declared loop names the kept direction itself; the normals name it through the kept side.
      const facing: number = AutoMovieGeometrySolidVector.dot(
        a.u,
        toward === undefined ? nB : toward.part,
      );
      quantities.facing = facing;
      partQuantities.facing = facing;
      const stationSpeed: number = AutoMovieGeometrySolidVector.norm(a.u);
      quantities.stationSpeed = stationSpeed;
      partQuantities.stationSpeed = stationSpeed;
      if (Math.abs(facing) <= 0)
        return refuse(
          "the part's station line is parallel to the host (facing 0)",
        );
      const side: number =
        facing > 0 === (toward !== undefined || keep === "outside") ? 1 : -1;
      quantities.side = side;
      partQuantities.side = side;
      sigma = side;
      partAcross = [side / stationSpeed, 0];
      if (width.type === "chord") {
        const lambda: number | null = solidRailOffset(
          (l: number): ISolidSurfaceJet1 | null =>
            l === 0 ? a : readJet1(part, curve.s + side * l, curve.phi),
          [side, 0],
          curve.point,
          width.chord,
        );
        if (lambda === null)
          return refuse(
            "the part's chord along its station line found no solution",
          );
        quantities.lambda = lambda;
        partQuantities.lambda = lambda;
        s = curve.s + side * lambda;
      } else {
        if (side * (width.station - curve.s) <= 0)
          return refuse(
            `the part's rail station ${width.station} does not lie on its kept side (side ${side}) of the curve point's station ${curve.s}`,
          );
        s = width.station;
      }
    } else {
      if (width.type !== "chord")
        return refuse("a fixed part station needs the station mode");
      const e: [number, number] | null = solidRailSquare(
        a,
        [curve.rate[0], curve.rate[1]],
        toward === undefined ? nB : toward.part,
        toward !== undefined || keep === "outside" ? 1 : -1,
        partQuantities,
        "part",
      );
      for (const [k, v] of Object.entries(partQuantities)) quantities[k] = v;
      if (e === null)
        return refuse(
          "the part's square direction failed (metric solve, vanishing speed or no side toward the host's normal)",
        );
      if (mode === "lean") solidRailLeaned(a, e, lean);
      quantities.partSquareS = e[0];
      quantities.partSquarePhi = e[1];
      partQuantities.partSquareS = e[0];
      partQuantities.partSquarePhi = e[1];
      partAcross = e;
      sigma = e[0] >= 0 ? 1 : -1;
      const lambda: number | null = solidRailOffset(
        (l: number): ISolidSurfaceJet1 | null =>
          l === 0 ? a : readJet1(part, curve.s + l * e[0], curve.phi + l * e[1]),
        e,
        curve.point,
        width.chord,
      );
      if (lambda === null)
        return refuse(
          "the part's chord along its square direction found no solution",
        );
      quantities.lambda = lambda;
      partQuantities.lambda = lambda;
      const section = solidRailSection(
        part,
        [curve.s + lambda * e[0], curve.phi + lambda * e[1]],
        curve.point,
        solidRailPlane(a, e),
        width.chord,
      );
      if (section.warnings !== undefined) warnings.push(...section.warnings);
      if (!section.success) sourceErrors = section.errors;
      const refined = section.value;
      if (refined === null)
        return refuse("the part's normal-section refinement did not converge");
      s = refined[0];
      phi = refined[1];
    }
    freshPartQuantities = partQuantities;
  }
  quantities.partS = s;
  quantities.partPhi = phi;

  // The host's direction square to the preimage, turned toward the
  // outside of the part.
  quantities.hostRateY = curve.rate[2];
  quantities.hostRateTheta = curve.rate[3];
  let across: [number, number] | null;
  let hostPlane: AutoMovieVector3Tuple;
  let hostWorldAcross: AutoMovieVector3Tuple;
  if (activeContact !== undefined && activeContact.hostComputed) {
    quantities.hostToward = activeContact.hostToward;
    if (activeContact.hostQuantities !== null)
      for (const [k, v] of Object.entries(activeContact.hostQuantities))
        quantities[k] = v;
    across = activeContact.hostAcross;
    if (across === null)
      return refuse(
        "the host's square direction failed (metric solve, vanishing speed or no side toward the part's normal)",
      );
    hostPlane = activeContact.hostPlane!;
    hostWorldAcross = activeContact.hostWorldAcross!;
  } else {
    const bCross: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
      b.u,
      b.v,
    );
    const hostTowardValue: number =
      AutoMovieGeometrySolidVector.dot(bCross, nA) /
      (AutoMovieGeometrySolidVector.norm(bCross) || 1);
    quantities.hostToward = hostTowardValue;
    const hostSquareQuantities: Record<string, number> = {};
    across = solidRailSquare(
      b,
      [curve.rate[2], curve.rate[3]],
      toward === undefined ? nA : toward.host,
      1,
      hostSquareQuantities,
      "host",
    );
    for (const [k, v] of Object.entries(hostSquareQuantities))
      quantities[k] =
      v;
    if (across === null) {
      if (activeContact !== undefined) {
        activeContact.hostComputed = true;
        activeContact.hostToward = hostTowardValue;
        activeContact.hostQuantities = hostSquareQuantities;
        activeContact.hostAcross = null;
      }
      return refuse(
        "the host's square direction failed (metric solve, vanishing speed or no side toward the part's normal)",
      );
    }
    hostPlane = solidRailPlane(b, across);
    hostWorldAcross = AutoMovieGeometrySolidVector.combine([
      [across[0], b.u],
      [across[1], b.v],
    ]);
    if (activeContact !== undefined) {
      activeContact.hostComputed = true;
      activeContact.hostToward = hostTowardValue;
      activeContact.hostQuantities = hostSquareQuantities;
      activeContact.hostAcross = across;
      activeContact.hostPlane = hostPlane;
      activeContact.hostWorldAcross = hostWorldAcross;
    }
  }
  quantities.acrossY = across[0];
  quantities.acrossTheta = across[1];
  let settled: ISolidRailSolveAtlasSection | null;
  let cachedHostJet: IAutoMovieSolidSurface.IJet | null = null;
  let freshHostReportNumbers: Record<string, number> | undefined;
  const atlasJet: ISolidRailAtlasJet = { jet: null, warned: false };
  if (
    activeContact !== undefined &&
    activeContact.hostRailSettled !== undefined &&
    activeContact.hostRailJet !== undefined &&
    Object.is(activeContact.hostRailWidth, hostWidth)
  ) {
    settled = activeContact.hostRailSettled;
    cachedHostJet = activeContact.hostRailJet;
    if (activeContact.hostRailNumbers !== undefined)
      for (const [key, value] of Object.entries(activeContact.hostRailNumbers))
        quantities["atlas." + key] = value;
  } else {
    const report: ISolidRailSolve.IAtlasReport = {
      reason: "",
      numbers: {},
    };
    // The initial chart displacement selects a local branch; every equation
    // is subsequently read on its actual retained face, including neighbours.
    settled = solidRailSolveAtlas(
      host,
      curve.face,
      [curve.y + hostWidth * across[0], curve.theta + hostWidth * across[1]],
      curve.point,
      hostPlane,
      hostWorldAcross,
      hostWidth,
      SOLID_RAIL_STEPS,
      SOLID_RAIL_ROUNDING,
      SOLID_RAIL_SWITCHES,
      report,
      atlasJet,
    );
    for (const [key, value] of Object.entries(report.numbers))
      quantities["atlas." + key] = value;
    if (settled === null) {
      sourceErrors = report.errors;
      return refuse(
        "the host's normal-section solve across the atlas: " + report.reason,
      );
    }
    freshHostReportNumbers = report.numbers;
  }
  const face: number = settled.face;
  const hostChart: [number, number] = [settled.chart[0], settled.chart[1]];
  const direction: [number, number] = [
    settled.direction[0],
    settled.direction[1],
  ];
  quantities.hostFace = face;
  quantities.hostY = hostChart[0];
  quantities.hostTheta = hostChart[1];
  const warningsBeforePartJet: number = warnings.length;
  const partJet: IAutoMovieSolidSurface.IJet | null =
    cachedPartJet !== null ? cachedPartJet : readJet(part, s, phi);
  if (partJet === null) return refuse("the part has no jet at its rail");
  if (
    cachedPartJet === null &&
    activeContact !== undefined &&
    warnings.length === 0 &&
    warningsBeforePartJet === 0
  ) {
    activeContact.partRailMode = mode;
    activeContact.partRailWidthType = partWidthType;
    activeContact.partRailWidthValue = partWidthValue;
    activeContact.partRailLean = lean;
    activeContact.partRailS = s;
    activeContact.partRailPhi = phi;
    activeContact.partRailSigma = sigma;
    activeContact.partRailAcross = [partAcross[0], partAcross[1]];
    activeContact.partRailJet = partJet;
    if (freshPartQuantities !== undefined)
      activeContact.partRailQuantities = freshPartQuantities;
  }
  const warningsBeforeHostJet: number = warnings.length;
  const hostJet: IAutoMovieSolidSurface.IJet | null =
    cachedHostJet !== null
      ? cachedHostJet
      : !atlasJet.warned && atlasJet.jet !== null
        ? atlasJet.jet
        : readJet(host.faces[face]!, hostChart[0], hostChart[1]);
  if (hostJet === null) return refuse("the host face has no jet at its rail");
  if (
    cachedHostJet === null &&
    activeContact !== undefined &&
    !atlasJet.warned &&
    warnings.length === warningsBeforeHostJet
  ) {
    activeContact.hostRailWidth = hostWidth;
    activeContact.hostRailSettled = {
      face,
      chart: [hostChart[0], hostChart[1]],
      direction: [direction[0], direction[1]],
    };
    activeContact.hostRailJet = hostJet;
    if (freshHostReportNumbers !== undefined)
      activeContact.hostRailNumbers = freshHostReportNumbers;
  }
  if (mode === "lean" && projectLeanAtRail) {
    // The lean is chosen on the contact chart. Carry the same direction in
    // world space to the rail, as the host's normal-section solve does.
    const world: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
      [partAcross[0], a.u],
      [partAcross[1], a.v],
    ]);
    const atRail: [number, number] | null =
      solidRailSolveProject(partJet, world);
    if (atRail === null)
      return refuse("the outward direction does not project onto the part rail");
    partAcross = atRail;
  }
  if (outJets !== undefined) {
    outJets.part = partJet;
    outJets.host = hostJet;
  }
  return {
    rail: {
      curve,
      s,
      phi,
      sigma,
      partAcross,
      partPoint: [partJet.p[0], partJet.p[1], partJet.p[2]],
      hostFace: face,
      host: hostChart,
      across: direction,
      hostPoint: [hostJet.p[0], hostJet.p[1], hostJet.p[2]],
    },
    refusal: null,
    quantities,
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}
