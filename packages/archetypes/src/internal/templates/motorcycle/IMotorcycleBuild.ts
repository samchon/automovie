export interface IMotorcycleBuild {
  readonly bodyDensity: number;
  readonly footrest: Readonly<{ readonly clear: number; readonly depth: number }>;
  readonly lamps: Readonly<{
    readonly shell: readonly [number, number, number];
    readonly head: readonly [number, number, number];
    readonly tail: readonly [number, number, number];
    readonly indicator: readonly [number, number, number];
    readonly underShield: number;
    readonly underBar: number;
    readonly beam: Readonly<{ readonly intensity: number; readonly range: number; readonly cone: number; readonly full: number }>;
  }>;
}
