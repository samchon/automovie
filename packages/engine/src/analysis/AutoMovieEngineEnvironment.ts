import {
  IAutoMovieContextOccluder,
  IAutoMovieEnvironmentContext,
  IAutoMovieEnvironmentInstant,
  IAutoMovieVector3,
  type IAutoMovieAnalysisSolid,
  type IAutoMovieHemisphereDirections,
  type IAutoMovieRayObstruction,
  type IAutoMovieReferenceGround,
  type IAutoMovieSolidBlockQuery,
  type IAutoMovieSolveSunPosition,
  type IAutoMovieSunDirection,
  type IAutoMovieSunPosition,
  type IAutoMovieValidateEnvironmentContext,
  type IAutoMovieValidation,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { directionLength } from "../internal/direction-admission/directionLength";
import { AutoMovieEngineAnalysis } from "./AutoMovieEngineAnalysis";

/** Public operations for Auto Movie Engine Environment. */
export namespace AutoMovieEngineEnvironment {
  /**
   * Validate a typed external environment context against building-owned IDs.
   *
   * Version 1 uses metres. Instant times are finite and strictly increasing.
   * Supply nonnegative direct and diffuse illuminance, and null or fractional
   * outdoor humidity. A positive direct beam requires the sun above the
   * reference horizon.
   *
   * Directions need a finite measured length above 1e-12. Occluder planes and
   * reserved IDs are checked at their fields. Findings use $input paths and
   * retain declaration order.
   */
  export function validateContext(
    props: IAutoMovieValidateEnvironmentContext.IProps,
  ): IAutoMovieValidation {
    const context: IAutoMovieEnvironmentContext = props.context;
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";
    const reserved: Set<string> = new Set<string>(props.reserved ?? []);

    if (context.version !== 1)
      out.push(
        "type",
        `${root}.version`,
        `environment context schema version must be 1, but was ${context.version}`,
        context.version,
      );
    if (context.units !== "meter")
      out.push(
        "type",
        `${root}.units`,
        `environment context units must be "meter", but were ${String(context.units)}`,
        context.units,
      );
    out.direction(`${root}.north`, context.north, "site north");
    out.direction(
      `${root}.ground.up`,
      context.ground.up,
      "reference ground up",
    );
    const up: IAutoMovieVector3 | null =
      directionLength(context.ground.up) === null
        ? null
        : AutoMovieEngineVector3.normalize(context.ground.up);

    function owned(id: string, path: string, label: string): void {
      if (reserved.has(id))
        out.push(
          "type",
          path,
          `${label} "${id}" is already owned by the building; external context must never reuse a building-owned id`,
          id,
        );
    }
    owned(context.id, `${root}.id`, "environment context id");

    const instantIds: Set<string> = new Set<string>();
    let previous: number | null = null;
    for (let index: number = 0; index < context.instants.length; ++index) {
      const instant: IAutoMovieEnvironmentInstant | undefined =
        context.instants[index];
      const path: string = `${root}.instants[${index}]`;
      if (instant === undefined) {
        out.push(
          "type",
          path,
          "a resident instant slot must contain its declared record",
          instant,
        );
        continue;
      }
      out.nonEmpty(`${path}.label`, instant.label, "instant label");
      if (instantIds.has(instant.id))
        out.push(
          "type",
          `${path}.id`,
          `instant id "${instant.id}" must be unique`,
          instant.id,
        );
      instantIds.add(instant.id);
      owned(instant.id, `${path}.id`, "instant id");
      if (previous !== null && instant.time <= previous)
        out.push(
          "range",
          `${path}.time`,
          `instants must be strictly increasing in time, but ${instant.time} follows ${previous}`,
          instant.time,
        );
      previous = instant.time;
      out.direction(`${path}.sun`, instant.sun, "sun direction");
      for (const [key, label] of [
        ["directNormalIlluminance", "direct normal illuminance"],
        ["diffuseHorizontalIlluminance", "diffuse horizontal illuminance"],
      ] as const)
        if (instant[key] < 0)
          out.push(
            "range",
            `${path}.${key}`,
            `${label} must be at or above zero, but was ${instant[key]}`,
            instant[key],
          );
      if (instant.outdoorRelativeHumidity !== null)
        out.range(
          `${path}.outdoorRelativeHumidity`,
          instant.outdoorRelativeHumidity,
          0,
          1,
          "outdoor relative humidity",
        );
      if (
        up !== null &&
        instant.directNormalIlluminance > 0 &&
        directionLength(instant.sun) !== null &&
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.normalize(instant.sun),
          up,
        ) <= 0
      )
        out.push(
          "range",
          `${path}.directNormalIlluminance`,
          `instant "${instant.id}" places the sun at or below the reference horizon, so its direct normal illuminance must be 0, but was ${instant.directNormalIlluminance}`,
          instant.directNormalIlluminance,
        );
    }

    const occluderIds: Set<string> = new Set<string>();
    for (let index: number = 0; index < context.occluders.length; ++index) {
      const occluder: IAutoMovieContextOccluder | undefined =
        context.occluders[index];
      const path: string = `${root}.occluders[${index}]`;
      if (occluder === undefined) {
        out.push(
          "type",
          path,
          "a resident occluder slot must contain its declared record",
          occluder,
        );
        continue;
      }
      out.nonEmpty(`${path}.kind`, occluder.kind, "occluder kind");
      if (occluderIds.has(occluder.id))
        out.push(
          "type",
          `${path}.id`,
          `occluder id "${occluder.id}" must be unique`,
          occluder.id,
        );
      occluderIds.add(occluder.id);
      owned(occluder.id, `${path}.id`, "occluder id");
      AutoMovieEngineAnalysis.validateSolidPlanes(
        occluder.planes,
        `${path}.planes`,
        "occluder",
        out,
      );
    }

    return out.toValidation();
  }

  /**
   * Project external occluders into analysis solids in context order.
   *
   * Each new record retains the occluder ID and borrows its plane array. Admit
   * the context before using the returned solids in an analysis.
   */
  export function contextSolids(
    context: IAutoMovieEnvironmentContext,
  ): IAutoMovieAnalysisSolid[] {
    return context.occluders.map(
      (occluder: IAutoMovieContextOccluder): IAutoMovieAnalysisSolid => ({
        id: occluder.id,
        planes: occluder.planes,
      }),
    );
  }

  /**
   * Estimate dew point in degrees Celsius with the Magnus water-pressure fit.
   *
   * Supply dry-bulb temperature in degrees Celsius and finite relative humidity
   * in (0, 1]. Inputs outside that domain throw. The fitted coefficients apply
   * over roughly -45 to 60 degrees Celsius. Extrapolation retains the
   * equation's singularities.
   */
  export function dewPoint(
    temperature: number,
    relativeHumidity: number,
  ): number {
    if (relativeHumidity <= 0 || relativeHumidity > 1)
      throw new Error(
        `a dew point needs a relative humidity within (0, 1], but was ${relativeHumidity}`,
      );
    const gamma: number =
      Math.log(relativeHumidity) +
      (MAGNUS_A * temperature) / (MAGNUS_B + temperature);
    return (MAGNUS_B * gamma) / (MAGNUS_A - gamma);
  }

  /**
   * Find an observation by exact instant ID, including case and whitespace.
   *
   * Return the first matching object from the context. A missing ID returns
   * null. Context admission establishes uniqueness.
   */
  export function instant(
    context: IAutoMovieEnvironmentContext,
    id: string,
  ): IAutoMovieEnvironmentInstant | null {
    return (
      context.instants.find(
        (instant: IAutoMovieEnvironmentInstant): boolean => instant.id === id,
      ) ?? null
    );
  }

  /**
   * Generate cosine-weighted unit directions around a finite normal.
   *
   * Count must be a positive safe integer. The normal must have finite
   * components and length above 1e-12. Scaling a finite direction with a very
   * large norm preserves its orientation.
   *
   * Samples use deterministic Hammersley order. The returned array grows with
   * count.
   */
  export function hemisphereDirections(
    props: IAutoMovieHemisphereDirections.IProps,
  ): IAutoMovieVector3[] {
    const count: number = props.count;
    if (
      count < 1 ||
      count > Number.MAX_SAFE_INTEGER ||
      Math.floor(count) !== count
    )
      throw new Error(
        `hemisphere sample count must be a positive safe integer, but was ${count}`,
      );
    if (AutoMovieEngineVector3.length(props.normal) <= AXIS_EPSILON)
      throw new Error("hemisphere sampling needs a non-zero normal");
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      props.normal,
    );
    // Duff et al.'s branchless orthonormal basis: `sign + normal.z` is never zero
    // because `sign` is chosen from the sign of `normal.z`, so there is no
    // singular pole to special-case.
    const sign: number = normal.z >= 0 ? 1 : -1;
    const a: number = -1 / (sign + normal.z);
    const b: number = normal.x * normal.y * a;
    const tangent: IAutoMovieVector3 = {
      x: 1 + sign * normal.x * normal.x * a,
      y: sign * b,
      z: -sign * normal.x,
    };
    const bitangent: IAutoMovieVector3 = {
      x: b,
      y: sign + normal.y * normal.y * a,
      z: -normal.y,
    };
    const out: IAutoMovieVector3[] = [];
    for (let index: number = 0; index < count; ++index) {
      const radial: number = (index + 0.5) / count;
      const angle: number = 2 * Math.PI * radicalInverse2(index);
      const radius: number = Math.sqrt(radial);
      const x: number = radius * Math.cos(angle);
      const y: number = radius * Math.sin(angle);
      const z: number = Math.sqrt(1 - radial);
      out.push({
        x: tangent.x * x + bitangent.x * y + normal.x * z,
        y: tangent.y * x + bitangent.y * y + normal.y * z,
        z: tangent.z * x + bitangent.z * y + normal.z * z,
      });
    }
    return out;
  }

  /**
   * Test a unit-direction ray against a list of admitted convex solids.
   *
   * The ray ends at maxDistance in metres, including its endpoint. The first
   * blocking solid returns true. An empty list returns false.
   */
  export function rayObstructed(
    props: IAutoMovieRayObstruction.IProps,
  ): boolean {
    return props.solids.some((solid: IAutoMovieAnalysisSolid): boolean =>
      solidBlocks({
        origin: props.origin,
        direction: props.direction,
        planes: solid.planes,
        maxDistance: props.maxDistance,
      }),
    );
  }

  /**
   * Test whether a direction rises above the reference ground plane.
   *
   * A positive dot product with normalized ground up is skyward. Horizontal
   * projections and a zero ground-up vector return false for finite
   * directions.
   */
  export function skyward(
    direction: IAutoMovieVector3,
    ground: IAutoMovieReferenceGround,
  ): boolean {
    return AutoMovieEngineVector3.dot(direction, AutoMovieEngineVector3.normalize(ground.up)) > 0;
  }

  /**
   * Clip a unit-direction world ray against convex half-spaces.
   *
   * The ray occupies distances from zero through maxDistance in metres. An
   * intersection at the positive maximum distance counts. A ray leaving at
   * distance zero has no positive exit and gives false.
   *
   * Supply admitted planes with dot(normal, point) ≤ offset on their inside. A
   * slope within 1e-12 times the plane-normal length is treated as parallel.
   */
  export function solidBlocks(
    props: IAutoMovieSolidBlockQuery.IProps,
  ): boolean {
    let enter: number = 0;
    let exit: number = props.maxDistance;
    for (const plane of props.planes) {
      const denominator: number = AutoMovieEngineVector3.dot(
        plane.normal,
        props.direction,
      );
      const distance: number =
        plane.offset - AutoMovieEngineVector3.dot(plane.normal, props.origin);
      if (Math.abs(denominator) <= PLANE_EPSILON * AutoMovieEngineVector3.length(plane.normal)) {
        // Parallel to this face: either forever inside it, or forever outside.
        if (distance < 0) return false;
        continue;
      }
      const parameter: number = distance / denominator;
      if (denominator > 0) exit = Math.min(exit, parameter);
      else enter = Math.max(enter, parameter);
      if (enter > exit) return false;
    }
    return exit > 0;
  }

  /**
   * Resolve the world unit vector from an admitted site toward the sun.
   *
   * Use elevation and azimuth in degrees, with azimuth east of site north. The
   * frame projects north onto the plane perpendicular to ground up, then uses
   * north crossed with up for east.
   *
   * A north vector with horizontal share at most 1e-6 throws. A light
   * travelling away from the sun uses the negated result.
   */
  export function sunDirection(
    props: IAutoMovieSunDirection.IProps,
  ): IAutoMovieVector3 {
    const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      props.context.ground.up,
    );
    const north: IAutoMovieVector3 = props.context.north;
    const horizontal: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      north,
      AutoMovieEngineVector3.scale(up, AutoMovieEngineVector3.dot(north, up)),
    );
    if (
      AutoMovieEngineVector3.length(horizontal) <=
      PARALLEL * AutoMovieEngineVector3.length(north)
    )
      throw new Error(
        "autoMovieSunDirection: context.north is parallel to context.ground.up, so it names no heading on the ground plane.",
      );

    const heading: IAutoMovieVector3 =
      AutoMovieEngineVector3.normalize(horizontal);
    const east: IAutoMovieVector3 = AutoMovieEngineVector3.cross(heading, up);
    const azimuth: number = (props.position.azimuth * Math.PI) / 180;
    const elevation: number = (props.position.elevation * Math.PI) / 180;
    const level: number = Math.cos(elevation);
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(heading, level * Math.cos(azimuth)),
        AutoMovieEngineVector3.scale(east, level * Math.sin(azimuth)),
      ),
      AutoMovieEngineVector3.scale(up, Math.sin(elevation)),
    );
  }

  /**
   * Estimate the sun's topocentric zenith, azimuth and elevation for a UTC
   * instant.
   *
   * Use geodetic latitude, east longitude and the proleptic Gregorian calendar.
   * Angles are in degrees and azimuth is east of north. Atmosphere defaults are
   * 1,013.25 millibars and 10 degrees Celsius. Observer elevation defaults to
   * zero metres.
   *
   * Inputs require site and atmosphere scalars, integer UTC calendar fields and
   * seconds from zero through 60, including fractional seconds. The solver
   * allows finite east longitudes of any sign and applies a refraction
   * correction at and above its geometric cutoff. The low-accuracy orbital
   * approximation is intended for dates within a few centuries of 2000. Extreme
   * dates or atmosphere inputs can exceed the formulas' numeric range.
   */
  export function solveSunPosition(
    props: IAutoMovieSolveSunPosition.IProps,
  ): IAutoMovieSunPosition {
    const height: number = props.elevation ?? 0;
    const pressure: number = props.pressure ?? 1013.25;
    const temperature: number = props.temperature ?? 10;
    assertSite(props, pressure, temperature);

    const jd: number = julianDay(props.utc);
    const t: number = (jd - 2451545) / 36525;

    // Meeus chapter 25: the sun's geometric longitude and distance.
    const meanLongitude: number = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
    const meanAnomaly: number = 357.52911 + 35999.05029 * t - 0.0001537 * t * t;
    const eccentricity: number =
      0.016708634 - 0.000042037 * t - 0.0000001267 * t * t;
    const centre: number =
      (1.914602 - 0.004817 * t - 0.000014 * t * t) *
        Math.sin(meanAnomaly * RADIAN) +
      (0.019993 - 0.000101 * t) * Math.sin(2 * meanAnomaly * RADIAN) +
      0.000289 * Math.sin(3 * meanAnomaly * RADIAN);
    const trueAnomaly: number = meanAnomaly + centre;
    const radius: number =
      (1.000001018 * (1 - eccentricity * eccentricity)) /
      (1 + eccentricity * Math.cos(trueAnomaly * RADIAN));

    // The principal nutation term, 17.20 arcseconds in sin Ω, corrects both the
    // apparent longitude and the sidereal time; 0.00569 degrees is aberration.
    const node: number = 125.04 - 1934.136 * t;
    const nutation: number = -0.00478 * Math.sin(node * RADIAN);
    const longitude: number = meanLongitude + centre - 0.00569 + nutation;
    const obliquity: number =
      23 +
      26 / 60 +
      (21.448 - 46.815 * t - 0.00059 * t * t + 0.001813 * t * t * t) / 3600 +
      0.00256 * Math.cos(node * RADIAN);
    const rightAscension: number = Math.atan2(
      Math.cos(obliquity * RADIAN) * Math.sin(longitude * RADIAN),
      Math.cos(longitude * RADIAN),
    );
    const declination: number = Math.asin(
      Math.sin(obliquity * RADIAN) * Math.sin(longitude * RADIAN),
    );

    // Meeus equation 12.4 plus the equation of the equinoxes.
    const sidereal: number =
      280.46061837 +
      360.98564736629 * (jd - 2451545) +
      0.000387933 * t * t -
      (t * t * t) / 38710000 +
      nutation * Math.cos(obliquity * RADIAN);
    const hourAngle: number =
      (sidereal + props.longitude) * RADIAN - rightAscension;

    // Reda and Andreas equations 26 to 37: parallax at the observer.
    const latitude: number = props.latitude * RADIAN;
    const parallax: number = (8.794 / (3600 * radius)) * RADIAN;
    const reduced: number = Math.atan(POLAR_RATIO * Math.tan(latitude));
    const x: number =
      Math.cos(reduced) + (height / EARTH_RADIUS) * Math.cos(latitude);
    const y: number =
      POLAR_RATIO * Math.sin(reduced) +
      (height / EARTH_RADIUS) * Math.sin(latitude);
    const denominator: number =
      Math.cos(declination) - x * Math.sin(parallax) * Math.cos(hourAngle);
    const shift: number = Math.atan2(
      -x * Math.sin(parallax) * Math.sin(hourAngle),
      denominator,
    );
    const topocentricDeclination: number = Math.atan2(
      (Math.sin(declination) - y * Math.sin(parallax)) * Math.cos(shift),
      denominator,
    );
    const topocentricHour: number = hourAngle - shift;

    const geometric: number =
      Math.asin(
        Math.sin(latitude) * Math.sin(topocentricDeclination) +
          Math.cos(latitude) *
            Math.cos(topocentricDeclination) *
            Math.cos(topocentricHour),
      ) / RADIAN;
    const refraction: number =
      geometric >= REFRACTION_FLOOR
        ? ((pressure / 1010) * (283 / (273 + temperature)) * 1.02) /
          (60 * Math.tan((geometric + 10.3 / (geometric + 5.11)) * RADIAN))
        : 0;
    const elevation: number = geometric + refraction;

    // Reda and Andreas equations 44 to 46: the astronomers' azimuth, measured
    // westward from south, turned to the navigators' bearing from north.
    const astronomers: number =
      Math.atan2(
        Math.sin(topocentricHour),
        Math.cos(topocentricHour) * Math.sin(latitude) -
          Math.tan(topocentricDeclination) * Math.cos(latitude),
      ) / RADIAN;
    const azimuth: number = (((astronomers + 180) % 360) + 360) % 360;
    return { zenith: 90 - elevation, azimuth, elevation };
  }

  /*
   * Magnus coefficients for saturation vapour pressure over water, as published
   * by Sonntag: `a` is dimensionless and `b` is in degrees Celsius.
   *
   * These coefficients select the engine's fitted water-vapour-pressure
   * approximation, rather than an authored material or weather record; other
   * dew-point approximations use different coefficients.
   */
  const MAGNUS_A: number = 17.62;

  const MAGNUS_B: number = 243.12;

  /*
   * Directions this short or shorter carry no direction at all.
   */
  const AXIS_EPSILON: number = 1e-12;

  /*
   * Reverse the unsigned 32-bit index into base-two fractional digits for the
   * hemisphere's deterministic angle. At most 32 iterations use constant storage;
   * the sampler reaches no wrapped index before exhausting JavaScript's array
   * length and retains no cross-call state.
   */
  function radicalInverse2(index: number): number {
    let bits: number = index >>> 0;
    let result: number = 0;
    let fraction: number = 0.5;
    while (bits > 0) {
      result += (bits & 1) * fraction;
      bits >>>= 1;
      fraction *= 0.5;
    }
    return result;
  }

  /*
   * A ray whose slope against a plane, the cosine between the ray and the plane's
   * unit normal, is this small or smaller runs parallel to it.
   */
  const PLANE_EPSILON: number = 1e-12;

  /*
   * Smallest horizontal share of `north` that still names a heading. Below it,
   * `north` lies within about 0.2 arcseconds of the up axis, where rounding in
   * the projection decides the heading rather than the authored vector.
   */
  const PARALLEL: number = 1e-6;

  /*
   * Degrees to radians.
   */
  const RADIAN: number = Math.PI / 180;

  /*
   * Unrefracted elevation in degrees below which refraction is not applied: the
   * sun's apparent radius, 0.26667 degrees, plus the 0.5667-degree refraction at
   * the horizon (Reda and Andreas 2004, NREL/TP-560-34302, section 3.14).
   */
  const REFRACTION_FLOOR: number = -(0.26667 + 0.5667);

  /*
   * Equatorial radius of the Earth in metres (Reda and Andreas 2004, eq. 28).
   */
  const EARTH_RADIUS: number = 6378140;

  /*
   * One minus the Earth's flattening, `b / a` (Reda and Andreas 2004, eq. 27).
   */
  const POLAR_RATIO: number = 0.99664719;

  /*
   * Julian Day of a proleptic Gregorian UTC instant (Meeus 1998, equation 7.1),
   * including the fraction of the day.
   */
  function julianDay(utc: IAutoMovieSolveSunPosition.IUtc): number {
    const late: boolean = utc.month > 2;
    const year: number = late ? utc.year : utc.year - 1;
    const month: number = late ? utc.month : utc.month + 12;
    const century: number = Math.floor(year / 100);
    const gregorian: number = 2 - century + Math.floor(century / 4);
    const day: number =
      utc.day + (utc.hour + (utc.minute + utc.second / 60) / 60) / 24;
    return (
      Math.floor(365.25 * (year + 4716)) +
      Math.floor(30.6001 * (month + 1)) +
      day +
      gregorian -
      1524.5
    );
  }

  /*
   * Refuse a site, instant or atmosphere outside the solver's domain, naming the
   * field.
   */
  function assertSite(
    props: IAutoMovieSolveSunPosition.IProps,
    pressure: number,
    temperature: number,
  ): void {
    const utc: IAutoMovieSolveSunPosition.IUtc = props.utc;
    const leap: boolean =
      (utc.year % 4 === 0 && utc.year % 100 !== 0) || utc.year % 400 === 0;
    const length: number =
      utc.month === 2
        ? leap
          ? 29
          : 28
        : [4, 6, 9, 11].includes(utc.month)
          ? 30
          : 31;
    const checks: [boolean, string][] = [
      [
        Math.abs(props.latitude) <= 90,
        "latitude must be within [-90, 90] degrees",
      ],
      [pressure > 0, "pressure must be above zero"],
      [temperature > -273.15, "temperature must be above -273.15"],
      [
        Number.isInteger(utc.year) && utc.year >= -4712,
        "utc.year must be an integer at or above -4712",
      ],
      [integerWithin(utc.month, 1, 12), "utc.month must be an integer 1 to 12"],
      [
        integerWithin(utc.month, 1, 12) && integerWithin(utc.day, 1, length),
        "utc.day must be an integer within the month",
      ],
      [integerWithin(utc.hour, 0, 23), "utc.hour must be an integer 0 to 23"],
      [
        integerWithin(utc.minute, 0, 59),
        "utc.minute must be an integer 0 to 59",
      ],
      [utc.second >= 0 && utc.second <= 60, "utc.second must be within [0, 60]"],
    ];
    for (const [valid, message] of checks)
      if (!valid) throw new Error(`solveAutoMovieSunPosition: ${message}.`);
  }

  /*
   * Whether a value is an integer within `[low, high]`.
   */
  function integerWithin(value: number, low: number, high: number): boolean {
    return Number.isInteger(value) && value >= low && value <= high;
  }
}
