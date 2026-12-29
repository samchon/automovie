import type { IFrame } from "./IFrame";
import type { IPlace } from "./IPlace";

/** One view of a computation. An inline request changes the view but keeps the reads. */
export class Frame implements IFrame {
  public readonly entry: IPlace["entry"];
  public readonly view: IPlace["view"];
  public readonly base: IPlace["base"];
  public readonly forest: IPlace["forest"];
  public readonly chain: IPlace["chain"];
  public readonly owner: IPlace["owner"];
  public readonly entryOwner: IPlace["entryOwner"];

  public constructor(
    place: IPlace,
    public readonly start: IPlace,
    public readonly inner: IFrame["inner"],
    public readonly inputScope: string,
    public readonly edges: IFrame["edges"],
    public readonly reads: IFrame["reads"],
    public readonly admissions?: IFrame["admissions"],
  ) {
    this.entry = place.entry;
    this.view = place.view;
    this.base = place.base;
    this.forest = place.forest;
    this.chain = place.chain;
    this.owner = place.owner;
    this.entryOwner = place.entryOwner;
  }

  /** A computation that reads no declarations needs no input table. */
  public get inputs(): IFrame["inputs"] {
    this.reads.inputs ??= new Map();
    return this.reads.inputs;
  }
}
