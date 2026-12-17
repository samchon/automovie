import type { IMotionCertificateProven } from "./IMotionCertificateProven";
import type { IMotionCertificateUncertain } from "./IMotionCertificateUncertain";
import type { IMotionCertificateViolated } from "./IMotionCertificateViolated";

/** What a certificate establishes for margins over a span. */
export type IMotionCertificate =
  | IMotionCertificateProven
  | IMotionCertificateUncertain
  | IMotionCertificateViolated;
