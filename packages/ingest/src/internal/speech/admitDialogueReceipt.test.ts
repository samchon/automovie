import type { IAutoMovieAdmitProductionTtsReceipt } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { admitDialogueReceipt } from "./admitDialogueReceipt";

describe("dialogue receipt shape admission", (): void => {
  test("identifies malformed bytes and non-object JSON before reading PCM", (): void => {
    const input: IAutoMovieAdmitProductionTtsReceipt.IProps = {
      line: { id: "a", text: "Hello" },
      pcmPath: "audio.wav",
      pcm: new Uint8Array(),
      receiptPath: "receipt.json",
      receipt: Uint8Array.of(0xc3),
      sampleRate: 48000,
    };
    assert.throws(() => admitDialogueReceipt(input), /"receipt.json" \[json\].*UTF-8/u);
    assert.throws(
      () => admitDialogueReceipt({ ...input, receipt: new TextEncoder().encode("[]") }),
      /\[json\].*not a JSON object/u,
    );
  });
});
