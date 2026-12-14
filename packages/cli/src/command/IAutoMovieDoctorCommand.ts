/** Inspect production subjects in Node without a graphics context. */
export interface IAutoMovieDoctorCommand {
  /** Select the headless preflight. */
  command: "doctor";

  /** Remaining module, subject and props arguments. */
  args: string[];
}
