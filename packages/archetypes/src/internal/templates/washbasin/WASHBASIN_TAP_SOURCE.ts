export const WASHBASIN_TAP_SOURCE = {
  type: "several" as const,
  sources: [
    {
      type: "web" as const,
      title: "Weinmann & Schanz, GROHE Eurosmart S-size washbasin mixer",
      address: "https://weinmann-schanz.de/de/en/Plumbing/Brand-search/Grohe/Bath-fittings/Series/Eurosmart/Grohe-Eurosmart-S-size-washbasin-mixer-sid1384227.html" as const,
    },
    {
      type: "web" as const,
      title: "Galaxus, GROHE Eurosmart single-lever basin mixer S-size",
      address: "https://www.galaxus.de/en/s4/product/grohe-eurosmart-single-lever-basin-mixer-s-size-bathroom-fittings-11042650" as const,
    },
  ],
  reads: "146 to 169 mm high, the outlet 56 to 95 mm high, a projection of 106 to 109 mm",
} as const;
