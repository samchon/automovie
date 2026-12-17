/**
 * SOMA-X's corrective network with its masks applied, over the joints and
 * vertices of the body weight template.
 *
 * Base64 fields store little-endian bytes. Units that move no vertex are left
 * out, and nothing else is.
 */
export interface IHumanBodyCorrectiveSource {
  /**
   * The joint of each network input in the weight source's `joints`. A joint
   * has six inputs, the first two columns of its turn by rows.
   */
  inputs: readonly number[];

  /** Uint32 offsets into `hiddenInputs` and `hiddenWeights`, one per unit and a sentinel. */
  hiddenStarts: string;

  /** Uint16 inputs each unit reads. */
  hiddenInputs: string;

  /** Float32 weights of those inputs. */
  hiddenWeights: string;

  /** Uint8 group of each unit. The units of one group reach the same vertices. */
  groups: string;

  /** Uint32 offsets into `reach`, one per group and a sentinel. */
  reachStarts: string;

  /** Uint16 template vertices, increasing within a group. */
  reach: string;

  /**
   * One bit per unit and vertex of its group's reach, lowest bit first, set
   * where the unit moves the vertex.
   */
  present: string;

  /** Float16 xyz displacements in centimetres, Human axes, one per set bit. */
  displacements: string;
}
