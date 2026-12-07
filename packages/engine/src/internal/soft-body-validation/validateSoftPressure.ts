import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftPressure,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { SOFT_MAX_PARTICLES } from "../soft-body-limits/SOFT_MAX_PARTICLES";
import {
  prepareSoftBodyVolume,
} from "../soft-body-pressure/prepareSoftBodyVolume";
import { validateSoftNumeric } from "./validateSoftNumeric";

/**
 * Admit a domain's pressure: amount and ambient not negative, a lattice large
 * enough for its closure, and a rest surface enclosing positive volume.
 */
export function validateSoftPressure(
  out: IAutoMovieViolationAppendSink,
  root: string,
  domain: IAutoMovieSoftBodyDomain,
): void {
  const pressure: IAutoMovieSoftPressure | null = domain.pressure ?? null;
  if (pressure === null) return;
  validateSoftNumeric(
    out,
    `${root}.pressure.amount`,
    "gas amount times temperature and gas constant",
    pressure.amount,
    0,
    false,
    Infinity,
  );
  validateSoftNumeric(
    out,
    `${root}.pressure.ambient`,
    "ambient pressure",
    pressure.ambient,
    0,
    false,
    Infinity,
  );
  const { columns, rows }: IAutoMovieSoftBodyDomain["lattice"] =
    domain.lattice;
  const minimumRows: number = pressure.closure === "sphere" ? 3 : 2;
  if (columns < 3 || rows < minimumRows) {
    out.push(
      "range",
      `${root}.lattice`,
      `a pressure ${pressure.closure} needs at least three columns and ${minimumRows} rows`,
      domain.lattice,
    );
    return;
  }
  if (
    Number.isInteger(columns) &&
    Number.isInteger(rows) &&
    columns * rows <= SOFT_MAX_PARTICLES &&
    domain.rest.length === 3 * columns * rows
  ) {
    const volume: number = prepareSoftBodyVolume(domain)(domain.rest);
    if (volume <= 0)
      out.push(
        "range",
        `${root}.rest`,
        "a pressure surface must enclose positive signed rest volume in cubic metres",
        volume,
      );
  }
}
