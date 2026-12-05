/** A link the sheet names, the field that names it and the joints it may be. */
export interface IVehicleRole<Link extends string> {
  link: Link;
  field: string;
  types: readonly string[];
}
