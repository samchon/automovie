/** The gate valve construction sizes no source read gives. */
export interface IValveEstimates {
  /** The pipe stub's length either side of the valve, as a share of the height. */
  run: number;
  /** The handwheel rim's thickness, metres. */
  rim: number;
  /** The bonnet's diameter as a share of the bore. */
  body: number;
}
