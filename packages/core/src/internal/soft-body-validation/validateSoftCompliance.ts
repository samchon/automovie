import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftCompliance,
  IAutoMovieSoftContact,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";
import { validateSoftNumeric } from "./validateSoftNumeric";

/**
 * Admit a domain's compliance and contact: every compliance not negative, the
 * thickness positive, the friction not negative; and, when a cord asks for
 * self-collision, a step bounded by the cord's thickness.
 *
 * A cord's self-contact is found at the end of a step, so a segment that
 * travels farther than the cord's radius in one step can pass through another
 * between two checks. The domain's declared design speed bounds the travel:
 * `fixedStepSeconds * referenceSpeed <= thickness` is required, the same
 * declared-speed premise the structural travel number rests on. The sheet
 * pass checks swept positions, so this additional bound applies to cords.
 */
export function validateSoftCompliance(
  out: IAutoMovieViolationAppendSink,
  root: string,
  domain: ISoftBodyDomainOrCloth,
): void {
  const lattice: IAutoMovieSoftBodyDomain | undefined = "lattice" in domain
    ? domain
    : undefined;
  const compliance: IAutoMovieSoftCompliance | null = lattice?.solver.compliance ??
    null;
  if (compliance !== null)
    for (const family of ["structural", "shear", "bend"] as const)
      validateSoftNumeric(
        out,
        `${root}.solver.compliance.${family}`,
        `${family} compliance`,
        compliance[family],
        0,
        false,
        Infinity,
      );
  const dihedral: number | null = compliance?.dihedral ?? null;
  if (dihedral !== null) {
    validateSoftNumeric(
      out,
      `${root}.solver.compliance.dihedral`,
      "dihedral compliance",
      dihedral,
      0,
      false,
      Infinity,
    );
    if (
      lattice !== undefined &&
      (lattice.lattice.columns < 2 ||
      lattice.lattice.rows < 2)
    )
      out.push(
        "type",
        `${root}.solver.compliance.dihedral`,
        "dihedral bending needs a sheet of at least two columns and two rows; a cord bends through `bend`",
        dihedral,
      );
  }
  if (!("lattice" in domain)) {
    validateSoftNumeric(
      out,
      `${root}.solver.stretchCompliance`,
      "stretch compliance",
      domain.solver.stretchCompliance,
      0,
      false,
      Infinity,
    );
    if (domain.solver.dihedralCompliance !== undefined)
      validateSoftNumeric(
        out, `${root}.solver.dihedralCompliance`, "dihedral compliance",
        domain.solver.dihedralCompliance, 0, false, Infinity,
      );
  }
  const contact: IAutoMovieSoftContact | null = domain.contact ?? null;
  if (contact !== null) {
    validateSoftNumeric(
      out,
      `${root}.contact.thickness`,
      "contact thickness",
      contact.thickness,
      0,
      true,
      Infinity,
    );
    validateSoftNumeric(
      out,
      `${root}.contact.friction`,
      "contact friction",
      contact.friction,
      0,
      false,
      Infinity,
    );
  }
  if (!domain.selfCollision || contact === null || !("lattice" in
    domain))
    return;
  const cord: boolean =
    domain.lattice.columns === 1 || domain.lattice.rows === 1;
  if (!cord) return;
  const travel: number =
    domain.solver.fixedStepDuration * domain.solver.referenceSpeed;
  if (travel > contact.thickness)
    out.push(
      "range",
      `${root}.solver.fixedStepSeconds`,
      `a cord's segment may not travel further than its radius in one step: fixedStepSeconds·referenceSpeed <= thickness (${contact.thickness}), but travels ${travel}`,
      domain.solver.fixedStepDuration,
      travel - contact.thickness,
    );
}
