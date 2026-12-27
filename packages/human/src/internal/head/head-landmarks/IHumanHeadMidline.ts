/** Midline of one person's face, mm: places forward of the nasion and heights over the floor. */
export interface IHumanHeadMidline {
  /** Glabella, sellion, subnasale and pogonion ahead of the nasion. */
  readonly gx: number;
  readonly rx: number;
  readonly snx: number;
  readonly pgx: number;

  /** Nasion over subnasale. */
  readonly noseRise: number;

  /** Radius of the chin's turn from the pogonion to the menton. */
  readonly turn: number;

  /** Heights of the menton, the pogonion, the stomion, the subnasale, the outer corner of the eye, the sellion, the nasion and the glabella. */
  readonly menton: number;
  readonly pg: number;
  readonly sto: number;
  readonly sn: number;
  readonly corner: number;
  readonly root: number;
  readonly n: number;
  readonly g: number;

  /** Signed distances of both lip borders and their contact ahead of Sn–Pg, mm. */
  readonly upperOffset: number;
  readonly lowerOffset: number;
  readonly stoOffset: number;

  /** Stomion ahead of the nasion and its drop under the subnasale, where the person's own chords place it. */
  readonly measured: readonly [ahead: number, drop: number] | undefined;
}
