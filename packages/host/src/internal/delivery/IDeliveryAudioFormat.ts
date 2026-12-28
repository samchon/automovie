/** Sample rate, interleaved channel count and FFmpeg's description of the layout. */
export interface IDeliveryAudioFormat {
  sampleRate: number;
  channels: number;
  layout: string;
}
