import type { IAutoMovieMaterial } from "@automovie/interface";

import { namedFacts } from "../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineModelValidation } from "../index";

describe("AutoMovieEngineModelValidation", (): void => {
  test("image container headers are read from bytes, never from a file name", (): void => {
    function bytes(...values: number[]): Uint8Array {
      return Uint8Array.from(values);
    }

    function beU32(value: number): number[] {
      return [
        (value >>> 24) & 0xff,
        (value >>> 16) & 0xff,
        (value >>> 8) & 0xff,
        value & 0xff,
      ];
    }

    function beU16(value: number): number[] {
      return [(value >>> 8) & 0xff, value & 0xff];
    }

    function leU16(value: number): number[] {
      return [value & 0xff, (value >>> 8) & 0xff];
    }

    function leU24(value: number): number[] {
      return [value & 0xff, (value >>> 8) & 0xff, (value >>> 16) & 0xff];
    }

    function chars(text: string): number[] {
      return [...text].map((character: string): number => character.charCodeAt(0));
    }

    const PNG_SIGNATURE: number[] = [
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ];

    /** A minimal PNG: signature, IHDR length, IHDR tag, then the two edges. */
    function png(width: number, height: number): Uint8Array {
      return bytes(
        ...PNG_SIGNATURE,
        ...beU32(13),
        ...chars("IHDR"),
        ...beU32(width),
        ...beU32(height),
      );
    }

    /**
     * A JPEG carrying one preceding segment before its frame header, so the reader
     * must actually walk the segment chain rather than read a fixed offset.
     */
    function jpeg(props: {
      width: number;
      height: number;
      marker?: number;
      lead?: number[];
    }): Uint8Array {
      return bytes(
        0xff,
        0xd8,
        ...(props.lead ?? [0xff, 0xe0, ...beU16(4), 0x00, 0x00]),
        0xff,
        props.marker ?? 0xc0,
        ...beU16(11),
        0x08,
        ...beU16(props.height),
        ...beU16(props.width),
        0x01,
        0x11,
        0x00,
      );
    }

    function webpLossy(width: number, height: number): Uint8Array {
      return bytes(
        ...chars("RIFF"),
        ...beU32(0),
        ...chars("WEBP"),
        ...chars("VP8 "),
        ...beU32(0),
        0x00,
        0x00,
        0x00,
        0x9d,
        0x01,
        0x2a,
        ...leU16(width),
        ...leU16(height),
      );
    }

    function webpLossless(width: number, height: number): Uint8Array {
      const packed: number = (width - 1) | ((height - 1) << 14);
      return bytes(
        ...chars("RIFF"),
        ...beU32(0),
        ...chars("WEBP"),
        ...chars("VP8L"),
        ...beU32(0),
        0x2f,
        packed & 0xff,
        (packed >>> 8) & 0xff,
        (packed >>> 16) & 0xff,
        (packed >>> 24) & 0xff,
        ...new Array<number>(5).fill(0),
      );
    }

    function webpExtended(width: number, height: number): Uint8Array {
      return bytes(
        ...chars("RIFF"),
        ...beU32(0),
        ...chars("WEBP"),
        ...chars("VP8X"),
        ...beU32(10),
        0x10,
        0x00,
        0x00,
        0x00,
        ...leU24(width - 1),
        ...leU24(height - 1),
      );
    }

    function hdr(props: {
      signature?: string;
      header?: string;
      resolution?: string;
    }): Uint8Array {
      return bytes(
        ...chars(
          `${props.signature ?? "#?RADIANCE"}\n${props.header ?? "FORMAT=32-bit_rle_rgbe"}\n\n${props.resolution ?? "-Y 512 +X 1024"}\n`,
        ),
      );
    }

    assert.deepEqual(
      [
        AutoMovieEngineModelValidation.readAutoMovieImageFacts(png(1024, 512)),
        AutoMovieEngineModelValidation.readAutoMovieImageFacts(
          jpeg({ width: 640, height: 480 }),
        ),
        AutoMovieEngineModelValidation.readAutoMovieImageFacts(
          webpLossy(300, 200),
        ),
        AutoMovieEngineModelValidation.readAutoMovieImageFacts(
          webpLossless(300, 200),
        ),
        AutoMovieEngineModelValidation.readAutoMovieImageFacts(
          webpExtended(4000, 3000),
        ),
        AutoMovieEngineModelValidation.readAutoMovieImageFacts(hdr({})),
        AutoMovieEngineModelValidation.readAutoMovieImageFacts(
          hdr({ signature: "#?RGBE", resolution: "-Y 16 +X 32" }),
        ),
      ],
      [
        { mediaType: "image/png", width: 1024, height: 512 },
        { mediaType: "image/jpeg", width: 640, height: 480 },
        { mediaType: "image/webp", width: 300, height: 200 },
        { mediaType: "image/webp", width: 300, height: 200 },
        { mediaType: "image/webp", width: 4000, height: 3000 },
        { mediaType: "image/vnd.radiance", width: 1024, height: 512 },
        { mediaType: "image/vnd.radiance", width: 32, height: 16 },
      ],
      "every accepted container reports its own media type and size",
    );

    assert.deepEqual(
      [
        AutoMovieEngineModelValidation.readAutoMovieImageFacts(
          jpeg({ width: 8, height: 4, lead: [0xff, 0xff, 0x01] }),
        ),
        AutoMovieEngineModelValidation.readAutoMovieImageFacts(
          jpeg({
            width: 8,
            height: 4,
            lead: [0xff, 0xdd, 0x00, 0x04, 0x00, 0x01, 0xff, 0xd0],
          }),
        ),
        AutoMovieEngineModelValidation.readAutoMovieImageFacts(
          jpeg({ width: 8, height: 4, lead: [0xff, 0xd8] }),
        ),
        AutoMovieEngineModelValidation.readAutoMovieImageFacts(
          jpeg({ width: 8, height: 4, marker: 0xc2 }),
        ),
        AutoMovieEngineModelValidation.readAutoMovieImageFacts(
          jpeg({ width: 8, height: 4, marker: 0xcf }),
        ),
      ],
      new Array(5).fill({ mediaType: "image/jpeg", width: 8, height: 4 }),
      "a JPEG frame header is found through fill bytes and declared standalone markers",
    );

    assert.deepEqual(
      namedFacts([
        [
          "nullBytes",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(null) === null,
        ],
        [
          "undefinedBytes",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(undefined) === null,
        ],
        [
          "empty",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(bytes()) === null,
        ],
        [
          "pngShort",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              png(4, 4).subarray(0, 23),
            ) === null,
        ],
        [
          "pngSignature",
          (): boolean => {
            const broken: Uint8Array = png(4, 4);
            broken[1] = 0x00;
            return (
              AutoMovieEngineModelValidation.readAutoMovieImageFacts(broken) === null
            );
          },
        ],
        [
          "pngChunk",
          (): boolean => {
            const broken: Uint8Array = png(4, 4);
            broken[12] = 0x49 + 1;
            return (
              AutoMovieEngineModelValidation.readAutoMovieImageFacts(broken) === null
            );
          },
        ],
        [
          "jpegSoiOnly",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              bytes(0xff, 0xd8, 0x00, 0x00),
            ) === null,
        ],
        [
          "jpegUnterminatedFill",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              bytes(0xff, 0xd8, 0xff, 0xff),
            ) === null,
        ],
        [
          "jpegNoLengthWord",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              bytes(0xff, 0xd8, 0xff, 0xe0),
            ) === null,
        ],
        [
          "jpegShortLength",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              bytes(0xff, 0xd8, 0xff, 0xe0, 0x00, 0x01),
            ) === null,
        ],
        [
          "jpegTruncatedFrame",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              bytes(0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00),
            ) === null,
        ],
        [
          "jpegHuffmanIsNotAFrame",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              bytes(0xff, 0xd8, 0xff, 0xc4, 0x00, 0x04, 0x00, 0x00),
            ) === null,
        ],
        [
          "jpegRestartWithoutDri",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              jpeg({ width: 8, height: 4, lead: [0xff, 0xd0] }),
            ) === null,
        ],
        [
          "jpegRestartWithZeroDri",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              jpeg({
                width: 8,
                height: 4,
                lead: [0xff, 0xdd, 0x00, 0x04, 0x00, 0x00, 0xff, 0xd0],
              }),
            ) === null,
        ],
        [
          "jpegMalformedDri",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              jpeg({
                width: 8,
                height: 4,
                lead: [0xff, 0xdd, 0x00, 0x03, 0x01],
              }),
            ) === null,
        ],
        [
          "jpegEndOfImage",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              bytes(0xff, 0xd8, 0xff, 0xd9),
            ) === null,
        ],
        [
          "webpShort",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              webpLossy(4, 4).subarray(0, 29),
            ) === null,
        ],
        [
          "webpRiff",
          (): boolean => {
            const broken: Uint8Array = webpLossy(4, 4);
            broken[0] = 0x00;
            return (
              AutoMovieEngineModelValidation.readAutoMovieImageFacts(broken) === null
            );
          },
        ],
        [
          "webpForm",
          (): boolean => {
            const broken: Uint8Array = webpLossy(4, 4);
            broken[8] = 0x00;
            return (
              AutoMovieEngineModelValidation.readAutoMovieImageFacts(broken) === null
            );
          },
        ],
        [
          "webpChunk",
          (): boolean => {
            const broken: Uint8Array = webpLossy(4, 4);
            broken[12] = chars("X")[0]!;
            return (
              AutoMovieEngineModelValidation.readAutoMovieImageFacts(broken) === null
            );
          },
        ],
        [
          "webpStartCode",
          (): boolean => {
            const broken: Uint8Array = webpLossy(4, 4);
            broken[23] = 0x00;
            return (
              AutoMovieEngineModelValidation.readAutoMovieImageFacts(broken) === null
            );
          },
        ],
        [
          "webpLosslessSignature",
          (): boolean => {
            const broken: Uint8Array = webpLossless(4, 4);
            broken[20] = 0x00;
            return (
              AutoMovieEngineModelValidation.readAutoMovieImageFacts(broken) === null
            );
          },
        ],
        [
          "hdrSignature",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              hdr({ signature: "#?HDR" }),
            ) === null,
        ],
        [
          "hdrNoBlankLine",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              bytes(...chars("#?RADIANCE\nFORMAT=32-bit_rle_rgbe")),
            ) === null,
        ],
        [
          "hdrTruncatedAtBlankLine",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              bytes(...chars("#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n")),
            ) === null,
        ],
        [
          "hdrEmptyResolutionLine",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              bytes(...chars("#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n")),
            ) === null,
        ],
        [
          "hdrFlippedScanlines",
          (): boolean =>
            AutoMovieEngineModelValidation.readAutoMovieImageFacts(
              hdr({ resolution: "+Y 512 +X 1024" }),
            ) === null,
        ],
      ]),
      {
        nullBytes: true,
        undefinedBytes: true,
        empty: true,
        pngShort: true,
        pngSignature: true,
        pngChunk: true,
        jpegSoiOnly: true,
        jpegUnterminatedFill: true,
        jpegNoLengthWord: true,
        jpegShortLength: true,
        jpegTruncatedFrame: true,
        jpegHuffmanIsNotAFrame: true,
        jpegRestartWithoutDri: true,
        jpegRestartWithZeroDri: true,
        jpegMalformedDri: true,
        jpegEndOfImage: true,
        webpShort: true,
        webpRiff: true,
        webpForm: true,
        webpChunk: true,
        webpStartCode: true,
        webpLosslessSignature: true,
        hdrSignature: true,
        hdrNoBlankLine: true,
        hdrTruncatedAtBlankLine: true,
        hdrEmptyResolutionLine: true,
        hdrFlippedScanlines: true,
      },
      "malformed and non-image bytes are reported rather than guessed",
    );
  });

  test("materialTextureSlots lists every texture a material binds with the color space it is read in", (): void => {
    const material: IAutoMovieMaterial = {
      id: "oak",
      name: null,
      baseColor: { r: 1, g: 1, b: 1, a: null, hex: null },
      metallic: 0,
      roughness: 1,
      emissive: null,
      opacity: 1,
      baseColorTexture: "oak-albedo",
      normalTexture: "oak-normal",
      emissiveTexture: "oak-glow",
      occlusionTexture: null,
      overlays: [
        {
          baseColorTexture: "grime",
          blend: "multiply",
          normalTexture: null,
          strength: 0.5,
        },
      ],
    };
    assert.deepEqual(
      AutoMovieEngineModelValidation.materialTextureSlots(material),
      [
        {
          path: ".baseColorTexture",
          reference: { asset: "oak-albedo", texCoord: 0, colorSpace: "srgb" },
          colorSpace: "srgb",
        },
        {
          path: ".normalTexture",
          reference: { asset: "oak-normal", texCoord: 0, colorSpace: "linear" },
          colorSpace: "linear",
        },
        {
          path: ".emissiveTexture",
          reference: { asset: "oak-glow", texCoord: 0, colorSpace: "srgb" },
          colorSpace: "srgb",
        },
        {
          path: ".overlays[0].baseColorTexture",
          reference: { asset: "grime", texCoord: 0, colorSpace: "srgb" },
          colorSpace: "srgb",
        },
      ],
      "every bound slot and its color space",
    );
  });
});
