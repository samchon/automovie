/** A closed line round the ear at twelve places with optional named swellings. */
export interface IHumanEarRingForm {
  readonly places: readonly number[];
  readonly swellings?: Readonly<Record<string, { readonly at: number; readonly height: number; readonly wide: number }>>;
}

/** Anatomical relief form of the auricle on the axes of its plate. */
export interface IHumanEarForm {
  readonly lean: number;
  readonly from: number;
  readonly breadth: number;
  readonly middle: number;
  readonly floor: number;
  readonly thickness: number;
  readonly helix: number;
  readonly narrow: number;
  readonly edge: { readonly reach: IHumanEarRingForm; readonly height: IHumanEarRingForm };
  readonly rim: { readonly reach: IHumanEarRingForm; readonly height: IHumanEarRingForm };
  readonly foot: { readonly reach: IHumanEarRingForm; readonly height: IHumanEarRingForm };
  readonly crus: { readonly turn: number; readonly back: number; readonly up: number; readonly height: number; readonly breadth: number };
  readonly furrow: { readonly reach: IHumanEarRingForm; readonly height: IHumanEarRingForm };
  readonly behind: { readonly reach: IHumanEarRingForm; readonly depth: IHumanEarRingForm };
  readonly tail: { readonly turn: number; readonly ease: number };
  readonly root: { readonly helix: number; readonly lobule: number; readonly ease: number };
}
